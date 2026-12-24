// Original, scalable Staunton-inspired silhouettes.
const forms={
 p:'<circle cx="22" cy="12" r="6"/><path d="M17 18 Q13 22 17 26 L13 32 L31 32 L27 26 Q31 22 27 18 Z"/>',
 r:'<path d="M10 5 H16 V11 H19 V5 H25 V11 H28 V5 H34 V16 L29 19 L30 31 H14 L15 19 L10 16 Z"/><path class="detail" d="M15 17 H29 M16 27 H28"/>',
 n:'<path d="M11 32 Q12 24 20 21 L15 19 L11 22 L6 18 L14 8 L17 8 L19 3 L24 7 Q35 9 34 21 Q33 27 31 32 Z"/><circle class="eye" cx="19" cy="12" r="1.6"/><path class="detail" d="M25 10 Q31 15 28 24 M10 18 L14 17"/>',
 b:'<circle cx="22" cy="5" r="2.7"/><path d="M22 8 Q9 17 15 23 L18 26 L14 32 H30 L26 26 L29 23 Q35 17 22 8 Z"/><path class="detail" d="M23 11 L17 19 M17 26 H27"/>',
 q:'<circle cx="7" cy="9" r="2.7"/><circle cx="15" cy="5" r="2.7"/><circle cx="22" cy="3" r="2.7"/><circle cx="29" cy="5" r="2.7"/><circle cx="37" cy="9" r="2.7"/><path d="M7 11 L13 25 L15 32 H29 L31 25 L37 11 L28 17 L29 7 L22 16 L15 7 L16 17 Z"/><path class="detail" d="M14 25 H30 M16 29 H28"/>',
 k:'<path d="M20 2 H24 V6 H28 V10 H24 V14 H20 V10 H16 V6 H20 Z"/><path d="M22 15 Q15 9 10 16 Q7 22 16 26 L14 32 H30 L28 26 Q37 22 34 16 Q29 9 22 15 Z"/><path class="detail" d="M16 26 H28 M22 15 V23"/>'
};
export function pieceSVG(type,color){
 const light=color==='w',fill=light?'#fff5df':'#30251e',stroke=light?'#493324':'#e0c3a0',detail=light?'#70533a':'#b99b78';
 return '<svg viewBox="0 0 44 44" aria-hidden="true"><g fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+forms[type]+'<path d="M13 31 H31 L34 35 V38 H10 V35 Z"/><path d="M10 38 H34 V41 H10 Z"/></g><style>.detail{fill:none;stroke:'+detail+';stroke-width:1.5}.eye{fill:'+detail+';stroke:none}</style></svg>';
}
