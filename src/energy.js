// Only the cumulative run total drives the music. Moving bank to total is neutral.
export const thresholds=[400,1500,3600,7200]
export function energy(s,bank=s.bank){
 return thresholds.filter(n=>s.total+bank>=n).length
}
export const accents=['#68ceff','#4dffca','#fc6bfa','#ffb555','#ffe277']
export const layers=['reeds','brass','rush','halo']
export const gains=[.29,.31,.31,.26]
