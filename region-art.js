/* Stage 11–15: supplied vector arena backgrounds, shared by gameplay and previews. */
window.DumiExpansionArt=window.DumiExpansionArt||{};
for(let n=11;n<=15;n++){
  const art=window.DumiExpansionArt[n]||(window.DumiExpansionArt[n]={});
  art.background='assets/vector/region-'+n+'.svg?v=59';
}
