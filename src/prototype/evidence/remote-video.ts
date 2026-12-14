const maxBytes=50*1024*1024;
const videoTypes:Record<string,string>={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};

/** Downloads a user-supplied HTTPS video in the browser; the link is never sent to Vardren. */
export async function loadRemoteVideo(link:string,request:typeof fetch=fetch):Promise<File>{
  let url:URL;try{url=new URL(link);}catch{throw new Error("Enter a valid HTTPS download link.");}
  if(url.protocol!=="https:"||url.username||url.password)throw new Error("Use an HTTPS link without a username or password in the address.");
  let response:Response;
  try{response=await request(url,{mode:"cors",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(30000)});}catch{throw new Error("Could not download the video. The provider must allow browser access and the link must still be valid.");}
  if(!response.ok||response.redirected)throw new Error("The video provider did not return a direct download.");
  const type=(response.headers.get("content-type")??"").split(";")[0].trim().toLowerCase();
  const extension=videoTypes[type];if(!extension)throw new Error("The download must be MP4, WebM or QuickTime video.");
  if(Number(response.headers.get("content-length"))>maxBytes)throw new Error("The video exceeds the 50 MB limit.");
  if(!response.body)throw new Error("The provider returned an empty file.");
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>maxBytes){await reader.cancel();throw new Error("The video exceeds the 50 MB limit.");}chunks.push(part.value);}}finally{reader.releaseLock();}
  if(!size)throw new Error("The provider returned an empty file.");
  return new File(chunks.map((item)=>new Uint8Array(item)),`imported-video.${extension}`,{type});
}
