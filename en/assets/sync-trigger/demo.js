(() => {
  const demo = document.getElementById('demo');
  const get = id => document.getElementById('tr-' + id);
  const channels = Array.from({length:17}, (_,i) => ({
    name: i === 16 ? 'EX_TRIG' : 'CH' + (i%8+1) + (i<8?'A':'B'),
    color: i === 16 ? '#ffce73' : ['#5fe9cb','#6bbaff','#c5a0ff','#fd94ae'][i%4]
  }));
  const presets = [
    {selected:1, ref:1, delays:{0:0,1:2000,2:6000,8:-2000,16:1500}},
    {selected:10, ref:10, delays:{0:0,9:1,10:2,11:3,16:2}},
    {selected:16, ref:9, delays:{0:0,1:3000,9:7000,16:-2000}},
    {selected:1, ref:0, delays:Array(16).fill(0)}
  ];
  const plot=get('plot'), field=get('delay'), range=get('range'), zoom=get('zoom');
  const signed = n => (n>0?'+':'')+n+' ns';
  let selected, ref, start, span, enabled, cursor;
  let progress=0, frame=0, last=0;
  const edge = i => channels[i].delay + (i===16 ? channels[ref].delay : 0);

  function stop() {
    cancelAnimationFrame(frame);
    frame=last=0;
    get('run').textContent='Trigger';
  }
  function showTime() {
    cursor.hidden=false;
    cursor.style.left=progress*100+'%';
    const time=Math.floor(start+progress*span);
    const count=enabled.filter(i=>edge(i)<=time).length;
    plot.querySelectorAll('.tr-row').forEach((row,k)=>{
      const age=time-edge(enabled[k]);
      row.classList.toggle('fired',age>=0 && age<1000000);
    });
    get('clock').textContent='t = '+signed(time);
    if (progress===1) {
      stop();
      get('state').textContent='Done · triggered '+count+' channels';
      get('run').textContent='Retrigger';
    }
    return count;
  }
  function tick(now) {
    if (last) progress=Math.min(1,progress+Math.min(100,now-last)/5200);
    last=now;
    const count=showTime();
    if (progress<1) {
      get('state').textContent='Scanning · triggered '+count+' / '+enabled.length;
      frame=requestAnimationFrame(tick);
    }
  }
  get('run').onclick=()=>{
    if (frame) {
      stop();
      get('state').textContent='Paused';
      get('run').textContent='Resume';
    } else {
      if (progress===1) progress=0;
      get('run').textContent='Pause';
      frame=requestAnimationFrame(tick);
    }
  };

  function draw() {
    stop();
    progress=0;
    enabled=channels.flatMap((ch,i)=>ch.on?[i]:[]);
    const full=zoom.value==='full', auto=zoom.value==='auto'||full;
    const times=enabled.map(edge);
    const min=Math.min(0,...times), max=Math.max(0,...times)+(full?1000000:0);
    const step=auto ? Math.max(1,Math.ceil((max-min)/4)) : Number(zoom.value);
    span=5*step;
    start=auto && step>1 ? Math.floor((min+max-span)/2) : (auto?(min+max)/2:edge(selected))-span/2;
    const pct=t=>(t-start)*100/span;
    const unit=step>=1000 && start%1000===0 && step%1000===0 ? 1000 : 1;
    const grid=document.createElement('div');
    grid.className='tr-grid';
    for (const k of [0,5]) {
      const mark=document.createElement('span');
      mark.style.left=k*20+'%';
      mark.textContent=(start+k*step)/unit+(unit===1?' ns':' μs');
      grid.append(mark);
    }
    if (start<=0 && start+span>=0) {
      const zero=document.createElement('i');
      zero.className='tr-zero';
      zero.style.left=pct(0)+'%';
      grid.append(zero);
    }
    cursor=document.createElement('i');
    cursor.className='tr-cursor';
    cursor.hidden=true;
    grid.append(cursor);
    plot.replaceChildren(grid);
    plot.style.setProperty('--row',275/Math.max(1,enabled.length)+'px');
    for (const i of enabled) {
      const row=document.createElement('div');
      row.className='tr-row'+(i===selected?' active':'');
      row.style.setProperty('--ch',channels[i].color);
      const t=edge(i);
      row.innerHTML='<span>'+channels[i].name+'</span><div class="tr-wave"><i></i></div><span>'+signed(t)+'</span>';
      const pulse=row.querySelector('i');
      pulse.style.left=Math.max(-2,pct(t))+'%';
      pulse.style.right=Math.max(-2,100-pct(t+1000000))+'%';
      pulse.hidden=t>start+span||t+1000000<start;
      plot.append(row);
    }
    get('count').textContent='Enabled '+enabled.length+' / 17';
    get('run').disabled=!enabled.length;
    get('state').textContent=enabled.length?'Ready':'Enable a channel';
    get('clock').textContent=step/unit+(unit===1?' ns':' μs')+' / div';
    get('hint').textContent=full?'Full pulses · each output stays high for 1 ms.':auto?
      'The dashed line marks CH1A at zero. Choose Full pulses to see falling edges.':
      'Centered on '+channels[selected].name+'. Choose Fit edges to show all rising edges.';
  }

  function sync() {
    channels.forEach((ch,i)=>{
      ch.button.classList.toggle('enabled',ch.on);
      ch.button.setAttribute('aria-pressed',selected===i);
    });
    get('name').textContent=channels[selected].name;
    get('enable').checked=channels[selected].on;
    get('ref').value=ref;
    get('label').textContent=selected===16?'Aux offset':'Delay';
    const delay=channels[selected].delay;
    field.value=range.value=delay;
    field.disabled=range.disabled=selected===0;
    for (const button of demo.querySelectorAll('[data-step]')) {
      const value=delay+Number(button.dataset.step);
      button.disabled=selected===0||value<-32768||value>32767;
    }
    get('sum').textContent=selected===0?'CH1A remains the zero reference even when disabled.':
      selected===16?'Relative to '+channels[ref].name+' ('+signed(edge(ref))+'), total '+signed(edge(16)):
      (delay<0?'Before CH1A by '+(-delay)+' ns':delay>0?'After CH1A by '+delay+' ns':'Aligned with CH1A')+
      (selected===ref&&channels[16].on?', EX_TRIG at '+signed(edge(16)):'');
    draw();
  }

  channels.forEach((ch,i)=>{
    const button=ch.button=i===16?get('ex'):document.createElement('button');
    if (i<16) {
      button.textContent=ch.name;
      demo.querySelector('.tr-bank').append(button);
      get('ref').add(new Option(ch.name,i));
    }
    button.onclick=()=>{ selected=i; sync(); };
  });
  function load() {
    const preset=presets[get('preset').selectedIndex];
    selected=preset.selected;
    ref=preset.ref;
    zoom.value='auto';
    channels.forEach((ch,i)=>{
      ch.on=i in preset.delays;
      ch.delay=preset.delays[i]??0;
    });
    sync();
  }
  get('preset').onchange=load;
  get('reset').onclick=load;
  get('enable').onchange=e=>{channels[selected].on=e.target.checked; sync();};
  get('ref').onchange=e=>{ref=Number(e.target.value); selected=16; sync();};
  function setDelay(value) {
    channels[selected].delay=Math.max(-32768,Math.min(32767,Math.round(value)));
    sync();
  }
  field.onchange=()=>setDelay(field.value===''?channels[selected].delay:Number(field.value));
  field.onkeydown=e=>{if(e.key==='Enter') field.blur();};
  range.oninput=()=>setDelay(Number(range.value));
  demo.querySelectorAll('[data-step]').forEach(button=>{
    button.onclick=()=>setDelay(channels[selected].delay+Number(button.dataset.step));
  });
  zoom.onchange=draw;
  load();
  demo.hidden=false;
  document.querySelector('a[href="#demo"]').hidden=false;
})();
