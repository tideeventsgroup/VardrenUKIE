import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,writeFile,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve,join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { processMedia } from "../src/server/media-process.ts";
const execute=promisify(execFile);
const python=resolve(".venv-redaction/bin/python");
const hash=(bytes)=>createHash("sha256").update(bytes).digest("hex");

test("a manual image mask changes the copy and preserves the original bytes",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"vardren-mask-test-"));
  try{
    const source=join(directory,"source.png");
    await execute(python,["-c","import cv2,numpy as np,sys; image=np.zeros((64,64,3),np.uint8); image[::2,::2]=255; cv2.imwrite(sys.argv[1],image)",source]);
    const bytes=await readFile(source);
    const originalHash=hash(bytes);
    const result=await processMedia(new Blob([bytes]),"image/png","photo",{regions:[{x:0,y:0,width:1,height:1}]});
    assert.equal(result.type,"image/png");
    assert.notEqual(hash(result.bytes),originalHash);
    assert.equal(hash(await readFile(source)),originalHash);
    const masked=join(directory,"masked.png");
    await writeFile(masked,result.bytes);
    const check=await execute(python,["-c","import cv2,numpy as np,sys; image=cv2.imread(sys.argv[1]); assert np.unique(image.reshape(-1,3),axis=0).shape[0]==1; print('opaque mask confirmed')",masked]);
    assert.match(check.stdout,/opaque mask confirmed/);
  }finally{await rm(directory,{recursive:true,force:true});}
});

test("automatic detection does not claim success on a blank image",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"vardren-detection-test-"));
  try{
    const source=join(directory,"blank.png");
    await execute(python,["-c","import cv2,numpy as np,sys; cv2.imwrite(sys.argv[1],np.zeros((64,64,3),np.uint8))",source]);
    const bytes=await readFile(source);
    await assert.rejects(processMedia(new Blob([bytes]),"image/png","photo",{faces:true}),/No identifiers were detected/);
  }finally{await rm(directory,{recursive:true,force:true});}
});

test("video masks produce a playable copy without the original audio track",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"vardren-video-test-"));
  try{
    const source=join(directory,"source.mp4");
    await execute("ffmpeg",["-y","-v","error","-f","lavfi","-i","testsrc=size=128x128:rate=25:duration=1","-f","lavfi","-i","sine=frequency=440:duration=1","-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac","-shortest",source]);
    const original=await readFile(source);
    const result=await processMedia(new Blob([original]),"video/mp4","bwv",{mute:true,regions:[{x:0,y:0,width:1,height:1}]});
    const output=join(directory,"output.mp4");
    await writeFile(output,result.bytes);
    const probe=await execute("ffprobe",["-v","error","-show_entries","stream=codec_type","-of","json",output]);
    const streams=JSON.parse(probe.stdout).streams;
    assert.ok(streams.some((stream)=>stream.codec_type==="video"));
    assert.equal(streams.some((stream)=>stream.codec_type==="audio"),false);
    assert.equal(hash(await readFile(source)),hash(original));
  }finally{await rm(directory,{recursive:true,force:true});}
});
