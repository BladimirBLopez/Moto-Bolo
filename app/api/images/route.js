import { requireAdmin } from '../../../lib/auth';
import { v2 as cloudinary } from 'cloudinary';

export const runtime = 'nodejs';

export async function POST(req) {
  const denied=await requireAdmin(req);if(denied)return denied;
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) {
    return Response.json({error:'Cloudinary no está configurado.'},{status:503});
  }
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!file || typeof file.arrayBuffer !== 'function' ||
        !['image/jpeg','image/png','image/webp'].includes(file.type) ||
        file.size > 4 * 1024 * 1024 || file.size === 0) {
      return Response.json({error:'Selecciona una imagen JPG, PNG o WebP de hasta 4 MB.'},{status:400});
    }
    cloudinary.config({cloud_name,api_key,api_secret,secure:true});
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await new Promise((resolve,reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {resource_type:'image',folder:form.get('kind')==='banner'?'dioxilife/banners':form.get('kind')==='payment-qr'?'dioxilife/pagos':'dioxilife/productos'},
        (error, result) => error ? reject(error) : resolve(result)
      );
      stream.end(buffer);
    });
    return Response.json({url:result.secure_url});
  } catch {
    return Response.json({error:'No se pudo subir la imagen a Cloudinary.'},{status:500});
  }
}
