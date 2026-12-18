(() => {
  "use strict";
  const porId = id => document.getElementById(id);
  const capa = porId("envelopeScreen");
  const conteudo = porId("cardContent");
  const controles = porId("topBar");
  const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
  let aberto = false;
  let transicao;
  let observador;
  let avisoTimer;
  let acordesTimer;
  let totalAbracos = 0;
  let velasApagadas = false;

  function avisar(texto) {
    const aviso = porId("toast");
    aviso.textContent = texto;
    aviso.hidden = false;
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => { aviso.hidden = true; }, 2300);
  }

  // Tempos de compasso, notas e durações da caixinha de música em fá maior.
  const melodia = [
    ["0:0:0","C4","8n"], ["0:0:3","C4","16n"], ["0:1:0","D4","4n"],
    ["0:2:0","C4","4n"], ["0:3:0","F4","4n"], ["1:0:0","E4","2n"],
    ["1:2:2","C4","8n"], ["1:3:1","C4","16n"], ["1:3:2","D4","4n"],
    ["2:0:2","C4","4n"], ["2:1:2","G4","4n"], ["2:2:2","F4","2n"],
    ["3:1:0","C4","8n"], ["3:1:3","C4","16n"], ["3:2:0","C5","4n"],
    ["3:3:0","A4","4n"], ["4:0:0","F4","4n"], ["4:1:0","E4","4n"],
    ["4:2:0","D4","2n"], ["5:0:2","Bb4","8n"], ["5:1:1","Bb4","16n"],
    ["5:1:2","A4","4n"], ["5:2:2","F4","4n"], ["5:3:2","G4","4n"],
    ["6:0:2","F4","2n."]
  ];
  let instrumento;
  let reverberacao;
  let musicaPedida = false;
  let musicaTocando = false;
  let versaoAudio = 0;
  function indicarMusica(tocando, aguardando = false) {
    musicaTocando = tocando;
    porId("musicLabel").textContent = tocando ? "Música: Ligada" : aguardando ? "Iniciando música…" : "Música: Pausada";
    porId("musicToggleBtn").setAttribute("aria-pressed", String(tocando));
    porId("musicToggleBtn").setAttribute("aria-label", tocando || aguardando ? "Pausar a música" : "Tocar a música");
    porId("musicIcon").setAttribute("href", "recursos/icones.svg#" + (tocando ? "volume-2" : "volume-x"));
  }
  function pausarMusica(reiniciar = false) {
    versaoAudio++;
    musicaPedida = false;
    const T = window.Tone;
    if (T && instrumento) {
      T.Destination.mute = true;
      if (reiniciar) T.Transport.stop();
      else if (T.Transport.state === "started") T.Transport.pause();
      instrumento.releaseAll();
    }
    indicarMusica(false);
  }
  async function tocarMusica() {
    const versao = ++versaoAudio;
    musicaPedida = true;
    indicarMusica(false, true);
    try {
      const T = window.Tone;
      if (!T) throw Error("Áudio indisponível");
      await T.start();
      if (versao !== versaoAudio || !aberto || document.hidden) return;
      if (!instrumento) {
        reverberacao = new T.Reverb({ decay: 3.2, wet: .42 }).toDestination();
        instrumento = new T.PolySynth(T.Synth, {
          oscillator: { type: "sine" },
          envelope: { attack: .03, decay: .55, sustain: .15, release: 1.6 }
        }).connect(reverberacao);
        instrumento.volume.value = -13;
        T.Transport.bpm.value = 76;
        const parte = new T.Part((quando, evento) => {
          instrumento.triggerAttackRelease(evento.nota, evento.duracao, quando, .72);
        }, melodia.map(([time, nota, duracao]) => ({ time, nota, duracao })));
        parte.loopEnd = "7:2:0";
        parte.loop = true;
        parte.start(0);
      }
      await reverberacao.ready;
      if (versao !== versaoAudio || !aberto || document.hidden) return;
      T.Destination.mute = false;
      T.Transport.start();
      indicarMusica(true);
    } catch {
      if (versao !== versaoAudio) return;
      pausarMusica();
      avisar("Toque em Música para tentar ouvir a melodia.");
    }
  }
  porId("musicToggleBtn").addEventListener("click", () => {
    if (musicaPedida) { pausarMusica(); avisar("Música pausada"); }
    else tocarMusica();
  });

  function festejar(grande = false) {
    if (reduzir.matches || !window.confetti) return;
    const opcoes = { colors:["#9D4B52","#C69553","#E8C5C1","#F4D8A8","#FFF8F2"], zIndex:4, disableForReducedMotion:true };
    window.confetti({ ...opcoes, particleCount:grande ? 75 : 55, spread:grande ? 85 : 75, origin:{ y:.58 } });
    if (grande) {
      clearTimeout(acordesTimer);
      acordesTimer = setTimeout(() => {
        if (!aberto || document.hidden || reduzir.matches) return;
        for (const [x, angle] of [[0,60],[1,120]]) window.confetti({ ...opcoes, particleCount:36, angle, spread:60, origin:{x,y:.68} });
      }, 240);
    }
  }
  function revelarAoRolar() {
    observador?.disconnect();
    const secoes = document.querySelectorAll(".revelar");
    secoes.forEach(el => el.classList.remove("aguarda-revelar"));
    if (reduzir.matches || !("IntersectionObserver" in window)) return;
    observador = new IntersectionObserver(entradas => {
      for (const {target, isIntersecting} of entradas) if (isIntersecting) {
        target.classList.remove("aguarda-revelar");
        observador.unobserve(target);
      }
    }, {rootMargin:"0px 0px 32px 0px"});
    for (const el of secoes) if (el.getBoundingClientRect().top > window.innerHeight) {
      el.classList.add("aguarda-revelar");
      observador.observe(el);
    }
  }

  const canvas = porId("ambientCanvas");
  const pincel = canvas.getContext("2d");
  let quadro, largura, altura;
  let particulas = [];
  function dimensionar() {
    if (!pincel) return;
    largura = window.innerWidth; altura = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr); canvas.height = Math.round(altura * dpr);
    pincel.setTransform(dpr,0,0,dpr,0,0);
    particulas = Array.from({ length:Math.min(34,Math.max(16,Math.floor(largura / 38))) }, () => ({
      x:Math.random()*largura, y:Math.random()*altura, raio:1.1+Math.random()*2.8,
      vx:(Math.random()-.5)*.22, vy:.08+Math.random()*.25, fase:Math.random()*6.3,
      alpha:.15+Math.random()*.4, cor:Math.random()>.4?"198,149,83":"157,75,82"
    }));
  }
  function moverParticulas() {
    pincel.clearRect(0,0,largura,altura);
    for (const p of particulas) {
      p.x = (p.x + p.vx + largura) % largura;
      p.y -= p.vy; p.fase += .015;
      if (p.y < -8) { p.y = altura + 8; p.x = Math.random()*largura; }
      pincel.beginPath(); pincel.arc(p.x,p.y,p.raio,0,Math.PI*2);
      pincel.fillStyle = "rgba("+p.cor+","+(p.alpha*(.65+.35*Math.sin(p.fase)))+")"; pincel.fill();
    }
    quadro = requestAnimationFrame(moverParticulas);
  }
  function atualizarFundo() {
    cancelAnimationFrame(quadro);
    if (!pincel) return;
    if (!aberto || document.hidden || reduzir.matches) { canvas.hidden = true; return; }
    canvas.hidden = false;
    dimensionar();
    quadro = requestAnimationFrame(moverParticulas);
  }
  window.addEventListener("resize", () => { if (!canvas.hidden) dimensionar(); }, {passive:true});

  function mostrar(destino = "carta", focar = true) {
    capa.hidden = true; conteudo.hidden = false; controles.hidden = false;
    const alvo = destino === "abraco" ? porId("tituloAbraco") : porId("carta");
    if (focar) alvo.focus({preventScroll:true});
    if (destino === "abraco") porId("abraco").scrollIntoView();
    else window.scrollTo(0,0);
    revelarAoRolar(); atualizarFundo();
  }
  function abrir(evento) {
    evento.preventDefault();
    if (aberto) return;
    aberto = true;
    capa.classList.add("abrindo");
    if (location.hash !== "#carta") history.pushState(null,"","#carta");
    tocarMusica();
    transicao = setTimeout(() => { mostrar(); festejar(); }, reduzir.matches ? 0 : 540);
  }
  function guardar(focar = true) {
    clearTimeout(transicao); clearTimeout(acordesTimer); clearTimeout(avisoTimer);
    porId("toast").hidden = true;
    aberto = false; pausarMusica(true);
    window.confetti?.reset();
    observador?.disconnect(); atualizarFundo();
    conteudo.hidden = true; controles.hidden = true; capa.hidden = false;
    capa.classList.remove("abrindo");
    window.scrollTo(0,0);
    if (focar) porId("openEnvelopeBtn").focus({preventScroll:true});
  }
  function seguirEndereco(inicial = false) {
    clearTimeout(transicao);
    if (location.hash === "#carta" || location.hash === "#abraco") {
      aberto = true; mostrar(location.hash.slice(1), !inicial);
    } else guardar(!inicial);
  }
  porId("openEnvelopeBtn").addEventListener("click", abrir);
  porId("envelopeBox").addEventListener("click", abrir);
  porId("envelopeBox").addEventListener("keydown", e => { if (e.key === " ") abrir(e); });
  porId("replayEnvelopeBtn").addEventListener("click", () => {
    history.pushState(null,"","#capa");
    guardar();
  });
  window.addEventListener("hashchange", () => seguirEndereco());
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && musicaPedida) pausarMusica();
    atualizarFundo();
  });
  window.addEventListener("pagehide", () => { pausarMusica(); cancelAnimationFrame(quadro); });
  window.addEventListener("pageshow", e => { if (e.persisted) seguirEndereco(true); });
  reduzir.addEventListener?.("change", () => { if (aberto) revelarAoRolar(); atualizarFundo(); });
  const tamanho = porId("fontSizeBtn");
  tamanho.addEventListener("click", () => {
    const grande = document.body.classList.toggle("large-text");
    tamanho.setAttribute("aria-pressed",String(grande));
    tamanho.setAttribute("aria-label",grande ? "Restaurar o tamanho da letra" : "Aumentar o tamanho da letra");
    porId("fontSizeLabel").textContent = grande ? "Letra Normal" : "Letra Maior";
    avisar(grande ? "Tamanho da letra aumentado" : "Tamanho padrão restaurado");
  });

  const bilhetes = {
    papai:["❤️","Parceria e cuidado com o Papai","O jeito incansável com que você cuida do papai e segura as pontas no dia a dia mostra a força imensa e o coração generoso que você tem."],
    iolanda:["🌸","Amor de mãe com a Iolanda e comigo","Eu e a Iolanda crescemos sabendo o que é ter uma mãe presente, atenta e guerreira. Um carinho que a gente carrega pra vida inteira."],
    netos:["☀️","Avó maravilhosa do Joaquim e da Bárbara","É lindo demais ver o Joaquim e a Bárbara crescendo cercados por esse mesmo colo e atenção que só você sabe dar — percebendo tudo antes mesmo de alguém pedir."],
    cafe:["☕","Nosso café sem pressa","Meu desejo para os seus 66 anos é leveza no coração, muita saúde e muitas tardes pra gente sentar juntos, tomar um café quentinho sem olhar no relógio e rir de qualquer bobagem."]
  };
  const familia = document.querySelectorAll("[data-family]");
  for (const botao of familia) botao.addEventListener("click", () => {
    for (const item of familia) item.setAttribute("aria-pressed",String(item === botao));
    const [emoji, titulo, mensagem] = bilhetes[botao.dataset.family];
    porId("familyEmoji").textContent = emoji;
    porId("familyTitle").textContent = titulo;
    porId("familyDesc").textContent = mensagem;
  });
  function vibrar(padrao) { if (!reduzir.matches && navigator.vibrate) navigator.vibrate(padrao); }
  function mudarVelas() {
    velasApagadas = !velasApagadas;
    const ilustracao = porId("cakeInteractive");
    ilustracao.classList.toggle("apagado",velasApagadas);
    ilustracao.setAttribute("aria-label",velasApagadas ? "Acender as velinhas de novo" : "Assoprar velas do bolo de 66 anos");
    porId("wishGrantedMsg").hidden = !velasApagadas;
    porId("blowBtnText").textContent = velasApagadas ? "Acender as velinhas de novo" : "Assoprar as velinhas";
    porId("cakeSubtitle").textContent = velasApagadas ? "Viva os seus 66 anos, mãe! 🎂✨" : "Feche os olhos, faça outro pedido e assopre novamente!";
    if (velasApagadas) {
      festejar(true); vibrar([40,60,40]);
      if (musicaTocando && instrumento) {
        const agora = window.Tone.now();
        ["F4","A4","C5","F5"].forEach((nota,i) => instrumento.triggerAttackRelease(nota,"2n",agora+i*.09,.6));
      }
    }
  }
  porId("cakeInteractive").addEventListener("click",mudarVelas);
  porId("blowCandlesBtn").addEventListener("click",mudarVelas);

  const carinhos = [
    "Abraço bem apertado entregue! Daqueles que a gente demora a soltar. ❤️",
    "Sinta meu carinho aí de pertinho, mãe. Você não precisa carregar tudo sozinha.",
    "Mais um abraço cheio de orgulho por ser seu filho!",
    "Um abraço quentinho com cheiro de café passado na hora ☕❤️",
    "Te amo demais, mãe! Que seus 66 anos sejam leves e cheios de paz."
  ];
  const coracoes = ["❤️","💛","✨","🤍"];
  const botaoAbraco = porId("hugBtn");
  botaoAbraco.addEventListener("click", evento => {
    totalAbracos++;
    porId("hugQuote").textContent = carinhos[(totalAbracos-1)%carinhos.length];
    const contador = porId("hugCounterWrap");
    contador.textContent = "Você já recebeu "+totalAbracos+(totalAbracos===1 ? " abraço apertado" : " abraços apertados")+" hoje ❤️";
    contador.hidden = false;
    vibrar([50,40,80]);
    if (reduzir.matches) return;
    const onda = document.createElement("span");
    onda.className = "onda"; onda.setAttribute("aria-hidden","true");
    botaoAbraco.parentElement.append(onda);
    setTimeout(() => onda.remove(),1250);
    const ret = botaoAbraco.getBoundingClientRect();
    const x = evento.clientX || ret.left + ret.width/2;
    const y = evento.clientY || ret.top + ret.height/2;
    for (let i=0;i<8;i++) {
      const el = document.createElement("span");
      el.className = "coracao-flutua"; el.setAttribute("aria-hidden","true");
      el.textContent = coracoes[i%coracoes.length];
      el.style.left = (x+(Math.random()-.5)*95)+"px"; el.style.top = (y-8)+"px";
      el.style.setProperty("--lado",(Math.random()*55-27)+"px");
      el.style.setProperty("--giro",(Math.random()*40-20)+"deg");
      el.style.setProperty("--espera",(i*.055)+"s");
      document.body.append(el);
      setTimeout(() => el.remove(),2700);
    }
  });
  seguirEndereco(true);
})();
