(() => {
  const paineis = Array.from(document.querySelectorAll("main > section"));
  const petalas = document.getElementById("petalas");
  const selo = document.querySelector(".bordado");
  const frase = document.querySelector(".bilhete > p");
  const anuncio = document.getElementById("anuncio");
  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  const frases = ["Pode demorar pra soltar, viu, mãe?", "Mais um, mãe. Bem apertado."];
  const cores = ["#d18a92", "#dcad8a", "#b56979", "#cf9fa3"];
  let repeticoes = 0;
  let limpeza;

  function darAbraco() {
    window.clearTimeout(limpeza);
    petalas.replaceChildren();
    selo.classList.remove("abracando");
    if (movimentoReduzido.matches) return;

    const altura = petalas.clientHeight + 45;
    const fragmento = document.createDocumentFragment();
    for (let i = 0; i < 18; i += 1) {
      const petala = document.createElement("i");
      petala.className = "petala";
      petala.style.setProperty("--x", ((i * 37 + 3) % 100) + "%");
      petala.style.setProperty("--atraso", ((i * 13) % 47) / 28 + "s");
      petala.style.setProperty("--tempo", (2.9 + (i % 4) / 4) + "s");
      petala.style.setProperty("--giro", ((i * 67) % 280) + "deg");
      petala.style.setProperty("--vento", (((i * 23) % 90) - 45) + "px");
      petala.style.setProperty("--queda", altura + "px");
      petala.style.setProperty("--cor", cores[i % cores.length]);
      fragmento.append(petala);
    }
    petalas.append(fragmento);
    // Reinicia também quando o botão é tocado durante o abraço anterior.
    void selo.offsetWidth;
    selo.classList.add("abracando");
    limpeza = window.setTimeout(() => {
      petalas.replaceChildren();
      selo.classList.remove("abracando");
    }, 5400);
  }

  function mostrarPainel(moverFoco) {
    const destino = paineis.find(painel => "#" + painel.id === location.hash) || paineis[0];
    for (const painel of paineis) painel.hidden = painel !== destino;
    if (moverFoco) destino.querySelector("h1, h2").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    window.clearTimeout(limpeza);
    petalas.replaceChildren();
    selo.classList.remove("abracando");
    if (destino.id === "abraco") {
      repeticoes = 0;
      frase.textContent = frases[0];
      anuncio.textContent = "";
      darAbraco();
    }
  }

  document.getElementById("repetir").addEventListener("click", () => {
    repeticoes += 1;
    frase.textContent = frases[repeticoes % frases.length];
    anuncio.textContent = frase.textContent;
    darAbraco();
  });
  window.addEventListener("hashchange", () => mostrarPainel(true));
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  document.documentElement.classList.add("com-js");
  mostrarPainel(Boolean(location.hash));
})();
