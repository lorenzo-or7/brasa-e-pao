/* Decodifica os clipes fora da thread principal e devolve cada quadro como JPEG.
   Os MP4 têm um único keyframe, então o scroll reversível depende deste cache. */
importScripts('../assets/vendor/mp4box.all.min.js');

const FPS = 25;
const fila = [];
let ocupado = false;

onmessage = (e) => { fila.push(e.data); proximo(); };

async function proximo() {
  if (ocupado || !fila.length) return;
  ocupado = true;
  const tarefa = fila.shift();
  try {
    const n = await decodificar(tarefa);
    postMessage({ tipo: 'fim', key: tarefa.key, n });
  } catch (err) {
    postMessage({ tipo: 'erro', key: tarefa.key, msg: String((err && err.message) || err) });
  }
  ocupado = false;
  proximo();
}

function descricao(mp4, id) {
  const trak = mp4.getTrackById(id);
  for (const entry of trak.mdia.minf.stbl.stsd.entries) {
    const box = entry.avcC || entry.hvcC;
    if (box) {
      const s = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
      box.write(s);
      return new Uint8Array(s.buffer, 8);
    }
  }
  throw new Error('configuração de vídeo ausente');
}

async function decodificar({ key, url, w, h, ultimo }) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = await r.arrayBuffer();
  buf.fileStart = 0;

  const mp4 = MP4Box.createFile();
  const { config, samples } = await new Promise((ok, falha) => {
    const lista = [];
    let cfg, total = Infinity;
    mp4.onError = (m) => falha(new Error(m));
    mp4.onReady = (info) => {
      const t = info.videoTracks[0];
      total = t.nb_samples;
      cfg = { codec: t.codec, codedWidth: t.video.width, codedHeight: t.video.height, description: descricao(mp4, t.id) };
      mp4.setExtractionOptions(t.id, null, { nbSamples: total });
      mp4.start();
    };
    mp4.onSamples = (id, u, s) => { lista.push(...s); if (lista.length >= total) ok({ config: cfg, samples: lista }); };
    mp4.appendBuffer(buf);
    mp4.flush();
  });

  const apoio = await VideoDecoder.isConfigSupported(config);
  if (!apoio.supported) throw new Error('codec sem suporte');

  const base = Math.min(...samples.map((s) => s.cts));
  const tela = new OffscreenCanvas(w, h);
  const ctx = tela.getContext('2d', { alpha: false });
  const prontos = [];
  let avisar = null, erro = null, n = 0;

  const dec = new VideoDecoder({
    output: (f) => { prontos.push(f); if (avisar) avisar(); },
    error: (e) => { erro = e; if (avisar) avisar(); }
  });
  dec.configure(config);

  const escoar = async () => {
    while (prontos.length) {
      const f = prontos.shift();
      const i = Math.round((f.timestamp / 1e6) * FPS);
      if (i <= ultimo) {
        ctx.drawImage(f, 0, 0, w, h);
        f.close();
        postMessage({ tipo: 'quadro', key, i, blob: await tela.convertToBlob({ type: 'image/jpeg', quality: 0.9 }) });
        n++;
      } else f.close();
    }
  };

  try {
    for (const s of samples) {
      if (erro) throw erro;
      dec.decode(new EncodedVideoChunk({
        type: s.is_sync ? 'key' : 'delta',
        timestamp: ((s.cts - base) / s.timescale) * 1e6,
        duration: (s.duration / s.timescale) * 1e6,
        data: s.data
      }));
      // segura a fila para não acumular VideoFrames em memória
      while (!erro && dec.decodeQueueSize > 4) {
        await escoar();
        if (dec.decodeQueueSize > 4) await new Promise((ok) => { avisar = ok; setTimeout(ok, 40); });
        avisar = null;
      }
      await escoar();
    }
    const fim = dec.flush();
    let acabou = false;
    fim.then(() => { acabou = true; if (avisar) avisar(); }, (e) => { erro = e; if (avisar) avisar(); });
    while (!acabou && !erro) {
      await escoar();
      if (!acabou && !erro) await new Promise((ok) => { avisar = ok; setTimeout(ok, 40); });
      avisar = null;
    }
    if (erro) throw erro;
    await escoar();
  } finally {
    prontos.forEach((f) => f.close());
    if (dec.state !== 'closed') dec.close();
  }
  return n;
}
