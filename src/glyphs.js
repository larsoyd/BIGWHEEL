// Small pictures that say at a glance what an effect does
export const glyphs=['Chip','Times','Stack','Nudge','Spin','Rise','Fall','Bolt','Flame','Skull','Match','Hop','Vault','Shield','Lid','Wedge','Twin','Clock','Dice','Flag','Chest','Eye','Cards','Gift','Heart','Gem','Link','Lock','Gauge','Valve','Crate','Scroll','Purse','Hat','Compass']
export const across=7,cell=96
// The colours of what is ivory: as it is, in a good effect and in a bad one
export const tones=['#fff1d2','#21e05c','#ff2b36']
const does={Chip:[1,20],Times:[2,3,21],Stack:[4,22],Nudge:[5,24,37],Spin:[6,25,36,66],Rise:[7,15],Fall:[30],Bolt:[8],Flame:[9,26],Skull:[10,27,33,35,40,65,82],Match:[11,29],
 Hop:[12,80,81],Vault:[13,23],Shield:[14,34],Lid:[28,68],Wedge:[42,44,45],Twin:[16,38,39],Clock:[18],Dice:[19,71],Flag:[32,64],Chest:[43],Eye:[46],Cards:[49,50,69],Gift:[47,48,51,52,53,70],Heart:[54],Gem:[17,41,67],Link:[55,56,57],Lock:[72],
 Gauge:[96,100],Crate:[97,101],Scroll:[78,99],Purse:[73,98,102],Hat:[74,75,76,77,103]}
const by=new Map(Object.entries(does).flatMap(([name,list])=>list.map(n=>[n,name])))
// The picture of an effect, by the number that the rules know it by
export const glyphOf=n=>by.get(n)
export const glyph=name=>{
 const i=glyphs.indexOf(name)
 return '<s class="glyph" style="--x:'+i%across+';--y:'+Math.floor(i/across)+'" aria-hidden="true"></s>'
}
