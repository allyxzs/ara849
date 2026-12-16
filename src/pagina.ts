// pagina.ts — UI-objeto do ARA 849: álbum de família antigo, página de
// papel cartão com fotos presas por cantoneiras, legenda manuscrita e
// seletor de época como abas do álbum.
export const PAGINA_HTML = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 849 · Colorização Histórica — álbum de família</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;color:#4a3826;
font-family:Georgia,"Times New Roman",serif;
background:repeating-linear-gradient(45deg,#3d2c1c 0 26px,#38291a 26px 52px)}
.album{max-width:1020px;margin:0 auto;background:#e9dfc8;border-radius:6px;
box-shadow:0 22px 48px #000c,inset 0 0 60px #c9b89688;padding:26px 34px 30px;position:relative}
.album::before{content:"";position:absolute;left:14px;top:0;bottom:0;width:2px;
background:repeating-linear-gradient(#b8a888 0 12px,transparent 12px 24px)}
.cabecalho{display:flex;justify-content:space-between;align-items:baseline;
border-bottom:2px solid #c9b896;padding-bottom:10px}
.cabecalho h1{margin:0;font-size:27px;color:#5a3d22}
.cabecalho span{font-style:italic;color:#8a7350;font-size:14px}
.abas{display:flex;gap:6px;margin-top:18px}
.abas button{font:inherit;background:#d8cbb2;color:#5a3d22;border:1px solid #b8a888;
border-bottom:none;border-radius:9px 9px 0 0;padding:8px 20px;cursor:pointer}
.abas button.ativa{background:#f7efda;font-weight:bold;box-shadow:0 -3px 8px #0002}
.pagina{background:#f7efda;border:1px solid #b8a888;border-radius:0 6px 6px 6px;
padding:22px;box-shadow:inset 0 0 40px #e3d5b466}
.fotos{display:grid;grid-template-columns:1fr 1fr;gap:26px}
.foto{position:relative;background:#fffdf6;padding:12px 12px 40px;
box-shadow:0 8px 20px #0004}
.foto:nth-child(1){transform:rotate(-1.1deg)}
.foto:nth-child(2){transform:rotate(.9deg)}
.foto .quadro{overflow:hidden;background:#2e2418}
.foto svg{display:block;width:100%;height:auto}
.foto figcaption{position:absolute;left:0;right:0;bottom:9px;text-align:center;
font-family:"Segoe Script","Bradley Hand",cursive;font-size:17px;color:#6a5638}
.cantoneira{position:absolute;width:34px;height:34px;background:#2e2a24;z-index:2}
.cantoneira.tl{top:-2px;left:-2px;clip-path:polygon(0 0,100% 0,0 100%)}
.cantoneira.tr{top:-2px;right:-2px;clip-path:polygon(0 0,100% 0,100% 100%)}
.cantoneira.bl{bottom:-2px;left:-2px;clip-path:polygon(0 0,0 100%,100% 100%)}
.cantoneira.br{bottom:-2px;right:-2px;clip-path:polygon(100% 0,100% 100%,0 100%)}
.notas{margin-top:22px;font-size:15.5px;line-height:1.75}
.notas .amostra{display:inline-block;width:15px;height:15px;border:1px solid #8a7350;
border-radius:3px;vertical-align:-2px;margin-right:5px}
.notas b{color:#5a3d22}
.rodape{margin-top:16px;color:#8a7350;font-style:italic;font-size:14px}
@media(max-width:760px){.fotos{grid-template-columns:1fr}}
</style></head><body>
<div class="album">
 <div class="cabecalho"><h1>Álbum de Família · ARA 849</h1>
 <span>colorização histórica · 127.0.0.1:8490</span></div>
 <div class="abas" id="abas"></div>
 <div class="pagina">
  <div class="fotos">
   <figure class="foto"><span class="cantoneira tl"></span><span class="cantoneira tr"></span>
    <span class="cantoneira bl"></span><span class="cantoneira br"></span>
    <div class="quadro" id="antes">revelando…</div>
    <figcaption id="leg-antes">como a foto chegou</figcaption></figure>
   <figure class="foto"><span class="cantoneira tl"></span><span class="cantoneira tr"></span>
    <span class="cantoneira bl"></span><span class="cantoneira br"></span>
    <div class="quadro" id="depois">colorindo…</div>
    <figcaption id="leg-depois">com as cores da época</figcaption></figure>
  </div>
  <div class="notas" id="notas">folheando o álbum…</div>
 </div>
 <div class="rodape">Troque a aba da época e veja a mesma foto com outra paleta.
 Pela CLI: <code>ara849 colorizar exemplo/foto-demo.json --svg antes-depois.svg</code></div>
</div>
<script>
const $=id=>document.getElementById(id);
const EPOCAS=["1900","1920","1940","1960"];
let epoca="1940", fotoDemo=null;
$("abas").innerHTML=EPOCAS.map(e=>
 '<button data-e="'+e+'" class="'+(e===epoca?"ativa":"")+'">anos '+e+'</button>').join("");
async function carregar(){
  if(!fotoDemo) fotoDemo=(await (await fetch("/api/demo")).json()).foto;
  const foto=Object.assign({},fotoDemo,{epoca});
  const d=await (await fetch("/api/colorizar",{method:"POST",
    headers:{"content-type":"application/json"},body:JSON.stringify(foto)})).json();
  // recorta o SVG duplo em duas metades, uma para cada foto do álbum
  const svg=d.antes_depois_svg;
  $("antes").innerHTML=svg.replace('viewBox="0 0 656 268"','viewBox="0 0 320 268"');
  $("depois").innerHTML=svg.replace('viewBox="0 0 656 268"','viewBox="336 0 320 268"');
  $("leg-antes").textContent=foto.titulo+", "+foto.ano+" (P&B)";
  $("leg-depois").textContent="paleta de "+epoca+" · confiança "+d.confianca_media+"%";
  $("notas").innerHTML="<b>Por que estas cores?</b><br>"+
    d.regioes.map(r=>'<span class="amostra" style="background:'+r.cor+'"></span>'+
      "<b>"+r.nome+"</b> "+r.cor+" ("+r.confianca+"%) — "+r.justificativa).join("<br>")+
    "<br><i>"+d.avisos.join(" ")+"</i>";
}
$("abas").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b)return;
  epoca=b.dataset.e;
  document.querySelectorAll("#abas button").forEach(x=>
    x.classList.toggle("ativa",x.dataset.e===epoca));
  carregar();
});
carregar();
</script></body></html>
`;
