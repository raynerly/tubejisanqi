const $ = id => document.getElementById(id);
const ids=['shape','material','density','diameter','width','thickness','length','lengthUnit','quantity','price','priceUnit'];
const fmt=(n,d=3)=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:d,minimumFractionDigits:d}).format(n);
let report='';
function calculate(){
 const custom=$('material').value==='custom'; $('customRow').hidden=!custom; $('densityRow').hidden=custom;
 const rho=Number(custom?$('density').value:$('material').value); $('densityLabel').textContent=$('material').value;
 const shape=$('shape').value, dimensionNames={round:'外径',square:'外边长',rectangle:'外长',ellipse:'外长轴'}, secondNames={rectangle:'外宽',ellipse:'外短轴'}; $('dimensionLabel').textContent=dimensionNames[shape]; $('widthRow').hidden=!secondNames[shape]; if(secondNames[shape]) $('widthLabel').textContent=secondNames[shape];
 const d=Number($('diameter').value),w=shape==='square'?d:(secondNames[shape]?Number($('width').value):d),t=Number($('thickness').value),len=Number($('length').value),q=Number($('quantity').value),priceText=$('price').value,price=Number(priceText);
 let error='';
 if(!Number.isFinite(rho)||rho<=0) error='请输入大于 0 的材料密度。';
 else if(!Number.isFinite(d)||d<=0) error='请输入大于 0 的外径。';
 else if(!Number.isFinite(w)||w<=0) error='请输入大于 0 的第二个外部尺寸。';
 else if(shape==='ellipse'&&w>d) error='椭圆管短轴不能大于长轴。';
 else if(!Number.isFinite(t)||t<=0||t*2>=Math.min(d,w)) error='壁厚须大于 0 且小于最小外部尺寸的一半。';
 else if(!Number.isFinite(len)||len<=0) error='请输入大于 0 的单支长度。';
 else if(!Number.isSafeInteger(q)||q<1) error='数量须为大于 0 的整数。';
 else if(priceText!==''&&(!Number.isFinite(price)||price<0)) error='单价不能小于 0。';
 const meters=len*($('lengthUnit').value==='mm'?.001:1), area=(shape==='round'?Math.PI*(d-t)*t:shape==='ellipse'?Math.PI/4*(d*w-(d-2*t)*(w-2*t)):d*w-(d-2*t)*(w-2*t)), per=area*rho/1000, piece=per*meters,total=piece*q,cost=total*price/($('priceUnit').value==='ton'?1000:1);
 if(!error&&![meters,per,piece,total,cost].every(Number.isFinite)) error='数值过大，请检查输入。';
 $('error').textContent=error; report='';
 for(const id of ['total','perMeter','perPiece','totalLength','cost']) $(id).textContent='—';
 if(error){$('summary').textContent='请检查输入参数';return}
 $('total').textContent=fmt(total);$('perMeter').textContent=fmt(per);$('perPiece').textContent=fmt(piece);$('totalLength').textContent=fmt(meters*q);$('cost').textContent=priceText===''?'—':fmt(cost,2);
 const name=$('material').selectedOptions[0].textContent, shapeName=$('shape').selectedOptions[0].textContent, spec=shape==='round'?`Φ${d} × ${t}`:secondNames[shape]?`${d} × ${w} × ${t}`:`${d} × ${t}`; $('summary').textContent=`${shapeName} · ${name} · ${spec} mm · ${q} 支`;
 report=`金属管材计算结果\n形状：${shapeName}\n材质：${name}（密度 ${rho} g/cm³）\n规格：${spec} mm\n单支长度：${len} ${$('lengthUnit').value==='m'?'米':'毫米'}；数量：${q} 支\n每米重量：${fmt(per)} kg/m\n单支重量：${fmt(piece)} kg\n总长度：${fmt(meters*q)} m\n总重量：${fmt(total)} kg\n材料成本：${priceText===''?'未填写单价':fmt(cost,2)+' 元'}\n理论值仅供参考，实际以过磅和合同约定为准。`;
}
ids.forEach(id=>$(id).addEventListener('input',calculate));
$('reset').addEventListener('click',()=>{$('form').reset();$('copyStatus').textContent='';calculate()});
$('copy').addEventListener('click',async()=>{if(!report){$('copyStatus').textContent='请先填写有效参数。';return}try{await navigator.clipboard.writeText(report);$('copyStatus').textContent='已复制计算结果。'}catch{const a=document.createElement('textarea');a.value=report;document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();$('copyStatus').textContent=ok?'已复制计算结果。':'复制失败，请手动记录结果。'}});
calculate();

// 本地服务运行时，扫码地址指向同一局域网内的电脑。
if (location.protocol === 'http:' && location.port === '8765') {
  $('scanCode').src = '/local-qr.png';
  $('scanLink').href = location.origin + '/';
  $('scanLink').textContent = '本地访问地址：' + location.origin;
}
