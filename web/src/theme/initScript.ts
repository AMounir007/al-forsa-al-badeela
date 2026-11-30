export const themeInitScript = `(function(){try{
var s=JSON.parse(localStorage.getItem('afb-store')||'null');
var st=(s&&s.state&&s.state.settings)||{};
var l=st.locale==='en'?'en':'ar';
var t=st.theme||'system';
var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
var e=document.documentElement;
e.lang=l;e.dir=l==='ar'?'rtl':'ltr';
e.classList.toggle('dark',d);
}catch(x){}})();`;
