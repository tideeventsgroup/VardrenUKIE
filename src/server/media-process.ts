import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, readFile, rm, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { z } from "zod";

const execute=promisify(execFile);
const optionsSchema=z.object({
  faces:z.boolean().default(false),plates:z.boolean().default(false),mute:z.boolean().default(false),
  start:z.number().min(0).max(3600).default(0),end:z.number().positive().max(3600).optional(),
  regions:z.array(z.object({x:z.number().min(0).max(1),y:z.number().min(0).max(1),width:z.number().positive().max(1),height:z.number().positive().max(1)})).max(20).default([]),
}).refine((value)=>value.faces||value.plates||value.mute||value.start>0||value.end!==undefined||value.regions.length>0,"Choose at least one processing operation.");


async function command(binary:string,args:string[],timeout=180_000) {
  try { return await execute(binary,args,{timeout,maxBuffer:128*1024,killSignal:"SIGKILL"}); }
  catch(error) {
    const cause=error as {code?:string;stderr?:string;killed?:boolean};
    if(cause.code==="ENOENT")throw new MediaError(503,"Media processing is not installed on this server.");
    if(cause.killed)throw new MediaError(422,"This clip took too long to process. Select a shorter section.");
    const message=cause.stderr?.trim().split("\n").at(-1);
    throw new MediaError(422,message?.startsWith("No identifiers")?message:"This media could not be processed. Choose a supported file or a shorter clip.");
  }
}

export class MediaError extends Error {
  status:number;
  constructor(status:number,message:string){super(message);this.status=status;}
}

export async function processMedia(file:Blob,mime:string,kind:string,input:unknown){
  const options=optionsSchema.parse(input);
  const photo=kind==="photo"||kind==="receipt";
  const audio=kind==="audio";
  if(file.size<1||file.size>50*1024*1024)throw new MediaError(413,"Choose an original smaller than 50 MB.");
  if(!photo&&!audio&&!["bwv","cctv"].includes(kind))throw new MediaError(400,"Only images, audio and video can be processed here.");
  if((photo&&(options.mute||options.start||options.end))||(audio&&(options.faces||options.plates||options.regions.length)))throw new MediaError(400,"These operations do not apply to this media type.");
  const directory=await mkdtemp(join(tmpdir(),"vardren-redaction-"));
  try {
    const source=join(directory,"original");
    await writeFile(source,Buffer.from(await file.arrayBuffer()),{mode:0o600});
    const result=join(directory,photo?"working.png":audio?"working.wav":"working.mp4");
    const config=join(directory,"options.json");
    const python=process.env.VARDREN_REDACTION_PYTHON??resolve(process.cwd(),".venv-redaction/bin/python");
    const ffmpeg=process.env.FFMPEG_PATH??"ffmpeg";
    const ffprobe=process.env.FFPROBE_PATH??"ffprobe";
    const processing:string[]=[];
    if(options.faces)processing.push("Automatic face masking");
    if(options.plates)processing.push("Automatic plate masking");
    if(options.regions.length)processing.push("Manual masks: "+options.regions.length);
    if(options.mute)processing.push("Audio removed or silenced");
    if(options.start||options.end)processing.push("Trimmed section");
    if(photo){
      await writeFile(config,JSON.stringify({...options,allowNoDetections:options.regions.length>0}),{mode:0o600});
      await command(python,[resolve(process.cwd(),"scripts/redaction/process.py"),source,result,config,"photo"]);
    }else{
      const format=audio?(mime.includes("wav")?"wav":mime.includes("ogg")?"ogg":mime.includes("webm")?"matroska":"mp3"):(mime.includes("webm")?"matroska":"mov");
      const sourceArgs=["-protocol_whitelist","file,pipe","-f",format];
      const probe=await command(ffprobe,["-v","error",...sourceArgs,"-show_entries","stream=width,height,codec_type","-show_entries","format=duration","-of","json",source],20_000);
      const details=JSON.parse(probe.stdout) as {format:{duration:string};streams:{width?:number;height?:number;codec_type:string}[]};
      const duration=Number(details.format?.duration);
      if(!Number.isFinite(duration)||duration<=0)throw new MediaError(422,"The media duration could not be read.");
      const end=options.end??duration;
      if(end>duration+0.1||end<=options.start||end-options.start>180)throw new MediaError(400,"Select a section of up to three minutes within the original.");
      if(details.streams.some((stream)=>(stream.width??0)*(stream.height??0)>3840*2160))throw new MediaError(422,"Videos above 4K are not supported.");
      const common=["-y","-nostdin","-v","error",...sourceArgs,"-i",source,"-ss",String(options.start),"-t",String(end-options.start),"-map_metadata","-1"];
      if(audio){
        await command(ffmpeg,[...common,"-map","0:a:0","-vn",...(options.mute?["-af","volume=0"]:[]),"-c:a","pcm_s16le",result]);
      }else{
        const clip=join(directory,"clip.mp4"),masked=join(directory,"masked.mp4");
        await command(ffmpeg,[...common,"-map","0:v:0","-map","0:a?","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=25","-c:v","libx264","-preset","veryfast","-crf","23","-c:a","aac",clip]);
        await writeFile(config,JSON.stringify({...options,allowNoDetections:options.mute||Boolean(options.start)||options.end!==undefined||options.regions.length>0}),{mode:0o600});
        await command(python,[resolve(process.cwd(),"scripts/redaction/process.py"),clip,masked,config,"video"]);
        await command(ffmpeg,["-y","-nostdin","-v","error","-protocol_whitelist","file,pipe","-i",masked,"-i",clip,"-map","0:v:0",...(options.mute?["-an"]:["-map","1:a?"]),"-c:v","libx264","-preset","veryfast","-crf","23","-c:a","aac","-map_metadata","-1","-movflags","+faststart",result]);
      }
    }
    if((await stat(result)).size>50*1024*1024)throw new MediaError(413,"The working copy exceeds 50 MB. Select a shorter clip.");
    const bytes=await readFile(result);
    return {bytes,type:photo?"image/png":audio?"audio/wav":"video/mp4",name:photo?"working.png":audio?"working.wav":"working.mp4",processing};
  }finally{await rm(directory,{recursive:true,force:true});}
}
