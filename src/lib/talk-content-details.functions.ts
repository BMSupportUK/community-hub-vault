import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const getTalkContentDetails=createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({posterId:z.string()}))
  .handler(async({data,context})=>{
    const {readTalkContentDetails}=await import('./talk-content-details.server');
    return readTalkContentDetails(data.posterId,context.supabase);
  });