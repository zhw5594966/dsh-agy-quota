window.__ModuleLoader__.load({
  id: 'dsh-agy-quota',
  factory(require) {
    const React = require('react'), h = React.createElement;
    const { createPortal } = require('react-dom');
    const NS = 'settings.agyQuota';
    const dictionaries = {
      en: { nav:'Antigravity quota', title:'Antigravity quota', refresh:'Refresh', refreshing:'Refreshing…', unavailable:'No local quota available. Start an Antigravity model conversation, then refresh.', error:'Could not contact the quota plugin.', updated:'Updated', source:'Local ACP · read-only', cached:'Cached', cachedHint:'Showing last known quota (local ACP worker is idle).', current:'Current', interval:'Automatic refresh interval', mode:'Composer indicator mode', agy:'Antigravity sessions only', always:'Always', seconds:'seconds', saving:'Saving…', session:'5 hours', weekly:'Weekly', reset:'Resets in', unknown:'Unknown', noReset:'No reset time', saveFailed:'Could not save preferences.', preferences:'Preferences' },
      zh: { nav:'Antigravity 额度', title:'Antigravity 额度', refresh:'刷新', refreshing:'刷新中…', unavailable:'未取得本机额度。请发起一次 Antigravity 模型对话，然后刷新。', error:'无法连接额度插件。', updated:'更新时间', source:'本地 ACP 只读', cached:'已缓存', cachedHint:'当前显示上次缓存额度（本地 ACP worker 未运行）。', current:'当前', interval:'自动刷新间隔', mode:'输入框指示器显示模式', agy:'仅 Antigravity 会话', always:'始终显示', seconds:'秒', saving:'保存中…', session:'5 小时', weekly:'每周', reset:'重置倒计时', unknown:'未知', noReset:'暂无重置时间', saveFailed:'无法保存设置。', preferences:'显示设置' }
    };
    // The alias names below are actual DSH 0.2.2-rc.5 tokens, unlike bg-l1/bg-l2.
    const css = `
.agyq{--aq-surface:var(--dsw-alias-bg-layer-1,#fff);--aq-card:var(--dsw-alias-bg-module-platform,#f4f5f7);--aq-border:var(--dsw-alias-border-l2,#d8dce2);--aq-text:var(--dsw-alias-label-primary,#20242b);--aq-muted:var(--dsw-alias-label-secondary,#5e6672);--aq-track:var(--dsw-alias-bg-overlay,#d6dce3);--aq-control:var(--dsw-alias-button-floating-fill,#fff);--aq-hover:var(--dsw-alias-button-floating-hover,#e8edf3);color:var(--aq-text,#20242b);font-size:12px;line-height:1.45;box-sizing:border-box}
body[data-ds-dark-theme] .agyq{--aq-surface:var(--dsw-alias-bg-layer-1,#232324);--aq-card:var(--dsw-alias-bg-module-platform,#353638);--aq-border:var(--dsw-alias-border-l2,#555b63);--aq-text:var(--dsw-alias-label-primary,#f4f5f7);--aq-muted:var(--dsw-alias-label-secondary,#b4bbc4);--aq-track:var(--dsw-alias-bg-overlay,#61666b);--aq-control:var(--dsw-alias-button-floating-fill,#2c2c2e);--aq-hover:var(--dsw-alias-button-floating-hover,#353638)}
.agyq button,.agyq select{font:inherit;color:var(--aq-text,#20242b);background:var(--aq-control,#fff);border:1px solid var(--aq-border,#d8dce2);border-radius:7px;padding:5px 9px;cursor:pointer}.agyq button:hover:not(:disabled){background:var(--aq-hover,#e8edf3)}.agyq button:disabled,.agyq select:disabled{opacity:.6;cursor:default}.agyq button:focus-visible,.agyq select:focus-visible{outline:2px solid #438bd1;outline-offset:2px}
.agyq-badge{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font-weight:600!important}.agyq-dot{width:7px;height:7px;border-radius:50%;background:#83909e;flex:none}.agyq-dot[data-level=good],.agyq-fill[data-level=good]{background:#219b68}.agyq-dot[data-level=warn],.agyq-fill[data-level=warn]{background:#c88a17}.agyq-dot[data-level=low],.agyq-fill[data-level=low]{background:#dc5050}
.agyq-pop{position:fixed;z-index:2147483000;width:340px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;padding:14px;border:1px solid var(--aq-border,#d8dce2);border-radius:12px;background:var(--aq-surface,#fff);box-shadow:0 8px 24px #0004}.agyq-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.agyq-heading{display:flex;align-items:center;gap:8px;min-width:0;font-size:14px;font-weight:650}.agyq-plan,.agyq-stale{border:1px solid var(--aq-border,#d8dce2);border-radius:999px;padding:2px 7px;background:var(--aq-card,#f4f5f7);font-size:11px;font-weight:500}.agyq-stale{color:var(--aq-muted,#5e6672)}.agyq-notice{margin:8px 0 0;color:var(--aq-muted,#5e6672);font-size:11px}.agyq-badge[data-stale=true]{opacity:.85}.agyq-grid{display:grid;gap:10px;margin-top:12px}.agyq-settings .agyq-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}.agyq-card,.agyq-preferences{padding:12px;border:1px solid var(--aq-border,#d8dce2);border-radius:10px;background:var(--aq-card,#f4f5f7)}.agyq-card[data-active=true]{border-color:#438bd1}.agyq-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.agyq-card-title{font-weight:650;font-size:12px}.agyq-current{border:1px solid #438bd1;border-radius:999px;padding:1px 6px;font-size:10px;font-weight:600;color:#438bd1}.agyq-row{margin-top:10px}.agyq-rowhead{display:flex;justify-content:space-between;gap:8px}.agyq-track{height:6px;background:var(--aq-track,#d6dce3);border-radius:99px;overflow:hidden;margin:5px 0}.agyq-fill{height:100%;background:#83909e;border-radius:99px}.agyq-muted{color:var(--aq-muted,#5e6672);font-size:11px}.agyq-footer{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px}.agyq-settings{max-width:800px;padding:20px}.agyq-settings .agyq-heading{font-size:20px}.agyq-preferences{margin-top:18px}.agyq-pref{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:12px}.agyq-pref select{max-width:55%}
`;
    const percent = x => typeof x === 'number' && Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—';
    const level = x => typeof x !== 'number' || !Number.isFinite(x) ? 'unknown' : x > .5 ? 'good' : x >= .2 ? 'warn' : 'low';
    function countdown(value) { if (!value) return null; const diff = Date.parse(value) - Date.now(); if (!Number.isFinite(diff)) return null; const m = Math.ceil(Math.max(0,diff)/60000); return `${Math.floor(m/1440) ? Math.floor(m/1440)+'d ' : ''}${Math.floor(m%1440/60)}h ${m%60}m`; }
    function useQuota(rpc) {
      const [state, set] = React.useState({ snapshot:null, preferences:{mode:'agy',interval:60}, error:false });
      const [refreshing,setRefreshing]=React.useState(false);
      const load = React.useCallback(async (force=false) => { if(force)setRefreshing(true); try { const result = await rpc.call('/api', `agy-quota/${force?'refresh':'status'}`, {}); if (!result?.ok) throw Error(); set({ ...result.value, error:false }); } catch { set(s => ({...s,error:true})); } finally { if(force)setRefreshing(false); } }, [rpc]);
      React.useEffect(() => { load(); const timer = setInterval(() => load(), state.preferences.interval * 1000); return () => clearInterval(timer); }, [load, state.preferences.interval]);
      return [state, load, set, refreshing];
    }
    function matchActiveGroup(windows, modelId) {
      if (typeof modelId !== 'string' || !modelId.trim() || !Array.isArray(windows) || !windows.length) return null;
      const m = modelId.trim().toLowerCase();
      const names = [...new Set(windows.map(w => w?.name).filter(Boolean))];
      if (m.includes('argon')) return names.find(n => n.toLowerCase().includes('argon')) || names.find(n => n.toLowerCase().includes('gemini')) || null;
      if (/(gemini|orchestrator|neon|carbon|hydrogen)/.test(m)) return names.find(n => { const l = n.toLowerCase(); return l.includes('gemini') && !l.includes('argon'); }) || names.find(n => n.toLowerCase().includes('gemini')) || null;
      if (/(claude|gpt|opus|sonnet|haiku|openai|codex)/.test(m)) return names.find(n => { const l = n.toLowerCase(); return l.includes('claude') || l.includes('gpt'); }) || null;
      return null;
    }
    function Contents({state,load,t,refreshing,activeGroup}) {
      const s=state.snapshot, groups=new Map();
      for(const w of s?.windows || []) { if(!groups.has(w.name)) groups.set(w.name,[]); groups.get(w.name).push(w); }
      const entries=[...groups];
      if(activeGroup) entries.sort(([a],[b])=>(a===activeGroup?-1:b===activeGroup?1:0));
      return h(React.Fragment,null,
        h('div',{className:'agyq-head'},h('div',{className:'agyq-heading'},h('span',null,t('title')),s?.plan&&h('span',{className:'agyq-plan'},s.plan),s?.stale&&h('span',{className:'agyq-stale'},t('cached'))),h('button',{type:'button',disabled:refreshing,onClick:()=>load(true)},t(refreshing?'refreshing':'refresh'))),
        s?.stale && h('p',{className:'agyq-notice'},t('cachedHint')),
        state.error ? h('p',{role:'alert'},t('error')) : !s || s.status!=='ok' ? h('p',null,t('unavailable')) : h('div',{className:'agyq-grid'},entries.map(([name,windows])=>h('section',{className:'agyq-card',key:name,'data-active':name===activeGroup?'true':undefined},h('div',{className:'agyq-card-head'},h('div',{className:'agyq-card-title'},name),name===activeGroup&&h('span',{className:'agyq-current'},t('current'))),['session','weekly'].map(kind=>{ const w=windows.find(x=>x.kind===kind), value=w?.remainingFraction, time=countdown(w?.resetTime); return h('div',{className:'agyq-row',key:kind},h('div',{className:'agyq-rowhead'},h('span',null,t(kind)),h('strong',null,percent(value))),h('div',{className:'agyq-track',role:'progressbar','aria-label':`${name} ${t(kind)}`,'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':typeof value==='number'?Math.round(value*100):undefined},h('div',{className:'agyq-fill','data-level':level(value),style:{width:`${typeof value==='number'?Math.max(0,Math.min(100,value*100)):0}%`}})),h('div',{className:'agyq-muted'},time ? `${t('reset')}: ${time} · ${new Date(w.resetTime).toLocaleString()}` : t('noReset'))); })))),
        h('div',{className:'agyq-footer agyq-muted'},h('span',null,t('source')),s?.updatedAt&&h('span',null,`${t('updated')}: ${s.stale ? new Date(s.updatedAt).toLocaleString() : new Date(s.updatedAt).toLocaleTimeString()}`)));
    }
    function Composer({rpc,t,directory}) {
      const [state,load,,refreshing]=useQuota(rpc), [open,setOpen]=React.useState(false), [position,setPosition]=React.useState(null);
      const anchor=React.useRef(null), panel=React.useRef(null);
      const selection=React.useSyncExternalStore(directory.subscribe,directory.getSnapshot);
      const current=selection.current; const provider=typeof current?.provider==='string' ? current.provider : current?.provider?.id;
      const modelId=typeof current?.model==='string' ? current.model : current?.model?.id;
      const visible=state.preferences.mode==='always'||provider==='agy-acp';
      React.useLayoutEffect(()=>{ if(!open||!visible||!anchor.current||!panel.current)return; const update=()=>{const a=anchor.current?.getBoundingClientRect(),p=panel.current?.getBoundingClientRect();if(!a||!p)return;const v=window.visualViewport, x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||window.innerWidth,hh=v?.height||window.innerHeight,margin=12;const left=Math.max(x+margin,Math.min(a.right-p.width,x+w-p.width-margin));const above=a.top-p.height-8,below=a.bottom+8;const top=Math.max(y+margin,Math.min(above<y+margin&&below+p.height<=y+hh-margin?below:above,y+hh-p.height-margin));setPosition(prev=>prev?.left===left&&prev?.top===top?prev:{left,top});};update();window.addEventListener('resize',update);window.addEventListener('scroll',update,true);window.visualViewport?.addEventListener('resize',update);window.visualViewport?.addEventListener('scroll',update);const observer=typeof ResizeObserver==='function'?new ResizeObserver(update):null;observer?.observe(panel.current);observer?.observe(anchor.current);return()=>{window.removeEventListener('resize',update);window.removeEventListener('scroll',update,true);window.visualViewport?.removeEventListener('resize',update);window.visualViewport?.removeEventListener('scroll',update);observer?.disconnect();};},[open,visible]);
      React.useEffect(()=>{if(!open)return;const outside=e=>{if(!anchor.current?.contains(e.target)&&!panel.current?.contains(e.target))setOpen(false)};const key=e=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);anchor.current?.focus();}};document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);};},[open]);
      if(!visible)return null;
      const allWindows=state.snapshot?.windows || [];
      const activeGroup=provider==='agy-acp' ? matchActiveGroup(allWindows, modelId) : null;
      const scopedWindows=activeGroup ? allWindows.filter(x=>x.name===activeGroup) : allWindows;
      const values=scopedWindows.map(x=>x.remainingFraction).filter(x=>typeof x==='number'&&Number.isFinite(x)), minimum=values.length?Math.min(...values):null;
      const badgeTitle=[activeGroup,state.snapshot?.stale?t('cachedHint'):null].filter(Boolean).join(' · ') || undefined;
      const pop=open?h('div',{ref:panel,className:'agyq agyq-pop',role:'dialog','aria-label':t('title'),style:{...position,visibility:position?'visible':'hidden'}},h('style',null,css),h(Contents,{state,load,t,refreshing,activeGroup})):null;
      return h('div',{className:'agyq'},h('style',null,css),h('button',{ref:anchor,type:'button',className:'agyq-badge','data-stale':state.snapshot?.stale?'true':undefined,title:badgeTitle,'aria-haspopup':'dialog','aria-expanded':open,onClick:()=>{setPosition(null);setOpen(v=>!v)}},h('span',{className:'agyq-dot','data-level':level(minimum),'aria-hidden':true}),`AGY ${percent(minimum)}`),pop&&createPortal(pop,document.body));
    }
    function Settings({rpc,t}) {
      const [state,load,set,refreshing]=useQuota(rpc), [saving,setSaving]=React.useState(false), [error,setError]=React.useState(false);
      async function save(next) { setSaving(true); setError(false); try { const result=await rpc.call('/api','agy-quota/preferences',next); if(!result?.ok)throw Error(); set(s=>({...s,preferences:next})); } catch {setError(true)} finally {setSaving(false)} }
      const p=state.preferences;
      return h('div',{className:'agyq agyq-settings'},h('style',null,css),h(Contents,{state,load,t,refreshing}),h('section',{className:'agyq-preferences'},h('strong',null,t('preferences')),h('div',{className:'agyq-pref'},h('label',{htmlFor:'agyq-mode'},t('mode')),h('select',{id:'agyq-mode',value:p.mode,disabled:saving,onChange:e=>save({...p,mode:e.target.value})},h('option',{value:'agy'},t('agy')),h('option',{value:'always'},t('always')))),h('div',{className:'agyq-pref'},h('label',{htmlFor:'agyq-interval'},t('interval')),h('select',{id:'agyq-interval',value:p.interval,disabled:saving,onChange:e=>save({...p,interval:Number(e.target.value)})},[30,60,120,300].map(n=>h('option',{key:n,value:n},`${n} ${t('seconds')}`)))),saving&&h('p',null,t('saving')),error&&h('p',{role:'alert'},t('saveFailed'))));
    }
    function Icon() { return h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M4.9 18a9 9 0 1 1 14.2 0'}),h('path',{d:'m12 14 4-4M8 19h8'}),h('circle',{cx:12,cy:14,r:1})); }
    return { inject:['slots','locale','connection','modelDirectories'], apply(ctx) {
      ctx.effect(()=>ctx.locale.register(NS,dictionaries),'Antigravity quota locale');
      const t=ctx.locale.bind(NS), rpc=ctx.get('connection').rpc;
      ctx.slots.inject('settings.section',()=>ctx.slots.register({name:'settings.section',id:'agy-quota',order:16,label:()=>t('nav'),locale:NS,inject:()=>({rpc,t})},Settings));
      ctx.slots.inject('settings.section.icon',()=>ctx.slots.register({name:'settings.section.icon',id:'agy-quota'},Icon));
      ctx.slots.inject('plugins.bundle.config',()=>ctx.slots.register({name:'plugins.bundle.config',key:'dsh-agy-quota',locale:NS,inject:()=>({rpc,t})},Settings));
      ctx.slots.inject('conversation.input.right',()=>ctx.slots.register({name:'conversation.input.right',id:'agy-quota-indicator',order:16,locale:NS,inject:sessionId=>({rpc,t,directory:ctx.get('modelDirectories').directoryFor(sessionId).store})},Composer));
    }};
  }
});
