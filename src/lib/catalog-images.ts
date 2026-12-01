import { supabase } from '@/integrations/supabase/client';
import type { z } from 'zod';
import { cropSchema } from './catalog-schema';
export async function prepareImage(file:File, crop?:z.infer<typeof cropSchema>):Promise<string>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Envie uma foto JPG, PNG ou WEBP.');
 if(file.size>10*1024*1024)throw new Error('A foto deve ter até 10 MB.');
 const image=await createImageBitmap(file);
 const box=crop?cropSchema.parse(crop):{x:0,y:0,width:1,height:1};
 const width=image.width*box.width,height=image.height*box.height,scale=Math.min(1,1200/Math.max(width,height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const ctx=canvas.getContext('2d');if(!ctx){image.close();throw new Error('Não foi possível processar a foto.');}
 ctx.drawImage(image,image.width*box.x,image.height*box.y,width,height,0,0,canvas.width,canvas.height);image.close();return canvas.toDataURL('image/jpeg',0.85);
}
export async function uploadPhoto(dataUrl:string){
 const blob=await (await fetch(dataUrl)).blob();
 const path=`products/${crypto.randomUUID()}.jpg`;
 const {error}=await supabase.storage.from('catalog-images').upload(path,blob,{contentType:'image/jpeg'});
 if(error)throw new Error('Não foi possível enviar a foto. Verifique sua permissão.');return path;
}
