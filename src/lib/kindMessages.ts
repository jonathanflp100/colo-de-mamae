/**
 * Mensagens carinhosas que aparecem quando a mãe (ou a família) registra algo.
 * Inspirado nas "respostas" que os apps de saúde feminina mostram ao registrar:
 * transforma uma tarefa cansativa num pequeno elogio.
 */

export type KindEvent = 'mamada' | 'mamadeira' | 'fralda' | 'sono_inicio' | 'sono_fim' | 'humor_bom' | 'humor_neutro' | 'humor_dificil' | 'chutes';

const MESSAGES: Record<KindEvent, string[]> = {
  mamada: [
    'Mamada registrada. Cada gota é amor em forma de alimento 💗',
    'Você está nutrindo uma vida. Isso é enorme, mamãe.',
    'Anotado! Beba um copo de água para você também 💧',
    'Mais uma mamada no diário. Você está indo muito bem.',
    'Registrado. Aproveite esse colinho, ele passa rápido 🥰',
    'Peito anotado! Na próxima, o app já sugere o outro lado.',
  ],
  mamadeira: [
    'Mamadeira registrada. Alimentar com amor é o que importa 💗',
    'Anotado! Barriguinha cheia, coração tranquilo.',
    'Registrado. Você está cuidando muito bem.',
  ],
  fralda: [
    'Fralda trocada! Bumbum sequinho, bebê feliz 😊',
    'Anotado. Fraldas em dia mostram que ele está mamando bem.',
    'Registrado! Mais uma troca, mais um cuidado.',
    'Feito! Você já é profissional nisso 💪',
  ],
  sono_inicio: [
    'Bons sonhos para o bebê 🌙 Aproveite para descansar também.',
    'Soneca começou. Que tal um chá e 5 minutos só seus?',
    'Shhh... o bebê está dormindo. Respire fundo, mamãe.',
  ],
  sono_fim: [
    'Soneca registrada! Bebê descansado aprende e cresce melhor.',
    'Acordou! Hora de muitos sorrisos (ou de mais uma mamada) 😄',
    'Sono anotado. O app já calcula a próxima janela de soneca.',
  ],
  humor_bom: [
    'Que bom! Guarde esse sentimento com carinho 💛',
    'Fico feliz por você hoje. Você merece dias leves.',
    'Que delícia de dia! Conte para sua turma o que deu certo 💬',
  ],
  humor_neutro: [
    'Anotado. Dias "mais ou menos" também fazem parte, e você está aqui 💛',
    'Obrigada por contar. Que tal um momento só seu hoje, nem que seja um banho demorado?',
    'Registrado. Amanhã é um novo dia, mamãe.',
  ],
  humor_dificil: [
    'Obrigada por contar. Dias difíceis passam, e você não está sozinha 💗',
    'Tudo bem não estar bem. Que tal desabafar na sua turma ou na Sala da Madrugada?',
    'Respire fundo. Pedir ajuda também é um jeito de cuidar do bebê.',
  ],
  chutes: [
    'Sessão salva! Cada chutinho é um "oi, mamãe" 👣',
    'Registrado. Que bebê animado!',
    'Anotado! Acompanhar os movimentos é um carinho com vocês dois.',
  ],
};

const EVENT_NAME = 'colodemae:kind-toast';

export function kindMessage(event: KindEvent): string {
  const list = MESSAGES[event];
  return list[Math.floor(Math.random() * list.length)];
}

/** Mostra a mensagem carinhosa (o KindToastHost, no Layout, desenha). */
export function showKindToast(eventOrText: KindEvent | string) {
  const text = (MESSAGES as Record<string, string[]>)[eventOrText] ? kindMessage(eventOrText as KindEvent) : eventOrText;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: text }));
}

export function onKindToast(listener: (text: string) => void): () => void {
  const handler = (e: Event) => listener((e as CustomEvent<string>).detail);
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}
