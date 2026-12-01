import { queryOptions } from '@tanstack/react-query';
import { getCatalog } from './catalog.functions';
import hero from '@/assets/brasa-hero.jpg';
import bacon from '@/assets/burger-bacon.jpg';
import bbq from '@/assets/burger-bbq.jpg';
import mushroom from '@/assets/burger-mushroom.jpg';
import spicy from '@/assets/burger-spicy.jpg';
import fries from '@/assets/brasa-fries.jpg';
export const catalogQuery=queryOptions({queryKey:['catalog'],queryFn:()=>getCatalog(),staleTime:0,refetchInterval:300000});
export const assetPhotos:Record<string,string>={'asset:hero':hero,'asset:bacon':bacon,'asset:bbq':bbq,'asset:mushroom':mushroom,'asset:spicy':spicy,'asset:fries':fries};
export function resolvePhoto(path:string|null,images:Record<string,string>){return path?(assetPhotos[path]??images[path]):undefined;}
