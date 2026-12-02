import { useEffect, useRef } from "react";
import { CoverBackground } from "../ui/CoverBackground.jsx";
import { isMotionReduced } from "../../sensory/tokens.js";
import { PieceErrorBoundary } from "../../app/ScreenError.jsx";

const FOV = (35 * Math.PI) / 180;
// Um pixel de arraste vira esse tanto de radiano: por tentativa, o suficiente para uma volta inteira
// em ~2 tela e meia de largura, sem exigir um arrasto enorme nem virar de leve com um toque sem querer.
const DRAG_SENSITIVITY = 0.012;
const FRICTION = 0.94; // a inércia do giro solto perde 6% de velocidade por quadro, até parar.

/**
 * As arestas de um `.glb`, em coordenadas do mundo: percorre os nós com suas matrizes e lê só as
 * primitivas de linha (modo 1). Devolve os vértices em pares, o centro e o raio da esfera do modelo.
 * ponytail: sem Three.js (172 KB gzip estourava o teto de JS); só lê o que estes modelos usam
 * (matriz por nó, posições float32 em linhas). Modelo com malha rala ou compressão Draco pede o Three de volta.
 */
/** @type {Map<string, ReturnType<typeof decodeGlb>>} */
const modelCache = new Map();
/** @param {string} url */
function getGlbEdges(url) {
  if (!modelCache.has(url))
    modelCache.set(
      url,
      decodeGlb(url).catch((error) => {
        modelCache.delete(url);
        throw error;
      }),
    );
  // Acabou de entrar no cache, se não estava: a busca nunca volta vazia.
  return /** @type {ReturnType<typeof decodeGlb>} */ (modelCache.get(url));
}
/** @param {string} url */
async function decodeGlb(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Modelo indisponível.");
  const bin = await response.arrayBuffer();
  const view = new DataView(bin);
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 20, jsonLength)));
  const dataStart = 20 + jsonLength + 8; // cabeçalho do glb, o pedaço JSON e o cabeçalho do pedaço BIN
  /** @type {number[]} */
  const segments = [];

  /** @param {number} index */
  const readAccessor = (index) => {
    const accessor = json.accessors[index];
    const bufferView = json.bufferViews[accessor.bufferView];
    const start = dataStart + (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
    return new Float32Array(bin.slice(start, start + accessor.count * 12));
  };
  /**
   * @param {number[]} a
   * @param {number[]} b
   */
  const multiplyMatrices = (a, b) => {
    // colunas, como no glTF
    const result = new Array(16).fill(0);
    for (let c = 0; c < 4; c++)
      for (let l = 0; l < 4; l++)
        for (let k = 0; k < 4; k++) result[c * 4 + l] += a[k * 4 + l] * b[c * 4 + k];
    return result;
  };
  /**
   * @param {number} index
   * @param {number[]} parent
   */
  const visitNode = (index, parent) => {
    const node = json.nodes[index];
    const matrix = multiplyMatrices(
      parent,
      node.matrix || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    );
    if (node.mesh != null) {
      for (const primitive of json.meshes[node.mesh].primitives) {
        if (primitive.mode !== 1) continue;
        const positions = readAccessor(primitive.attributes.POSITION);
        for (let i = 0; i < positions.length; i += 3) {
          const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
          segments.push(
            matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
            matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
            matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14],
          );
        }
      }
    }
    (node.children || []).forEach((/** @type {number} */ child) => visitNode(child, matrix));
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  json.scenes[json.scene || 0].nodes.forEach((/** @type {number} */ rootNode) =>
    visitNode(rootNode, identity),
  );

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < segments.length; i++) {
    const axis = i % 3;
    min[axis] = Math.min(min[axis], segments[i]);
    max[axis] = Math.max(max[axis], segments[i]);
  }
  const center = min.map((value, axis) => (value + max[axis]) / 2);
  for (let i = 0; i < segments.length; i++) segments[i] -= center[i % 3];
  return { segments, radius: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 };
}

/**
 * Um modelo `.glb` de `public/models-3d`, só em arestas, flutuando em gravidade zero: gira devagar
 * em dois eixos e sobe e desce sem apoio, desenhado num canvas 2D com projeção em perspectiva.
 * A cor é a de destaque do app. Sob movimento reduzido, fica parado; fora da tela, também: o quadro só
 * corre com o palco à vista.
 *
 * Regra global (todo modelo, sem exceção): arrasto muda o giro. O dedo ou o mouse em cima gira o
 * objeto na hora, por cima da flutuação automática, e soltar solta com a mesma inércia de quem gira um
 * pião — desacelera sozinho até parar. Sob movimento reduzido, sem inércia solta: o giro só muda
 * enquanto o dedo está em cima, e para junto com ele (é o leitor pedindo, não autoplay).
 * @param {object} props
 * @param {string} props.file - Endereço do `.glb` em `public/models-3d`.
 * @param {string} props.label - Nome acessível do modelo; vazio deixa o modelo como ornamento, fora da leitura.
 * @param {string} [props.className=""] - Classes extras do quadro.
 * @param {boolean} [props.hasBackground=true] - Mostra a malha de pontos da capa atrás do modelo.
 * @returns {import("react").JSX.Element} O quadro do modelo.
 */
function Model3DInner({ file, label, className = "", hasBackground = true }) {
  const stage = useRef(/** @type {HTMLDivElement|null} */ (null));

  useEffect(() => {
    // O efeito roda depois do mount, com o palco já na página.
    const stageElement = /** @type {HTMLDivElement} */ (stage.current);
    const canvas = document.createElement("canvas");
    stageElement.appendChild(canvas);
    // Sem contexto 2D (raro), o getContext dá null e o primeiro desenho lança: a rede da peça segura a tela.
    const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    const isReduced = isMotionReduced();
    /** @type {{segments: number[], radius: number}|null} */
    let model = null;
    let frame = 0;
    let isAlive = true;
    let isVisible = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    // O giro por arrasto: um deslocamento somado ao da flutuação automática, mais a inércia depois de soltar.
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotationX = 0;
    let rotationY = 0;
    let velocityX = 0;
    let velocityY = 0;

    const fitCanvas = () => {
      dpr = Math.min(devicePixelRatio, 2);
      width = stageElement.clientWidth;
      height = stageElement.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    /** @type {string} */
    let color;
    const updateColor = () => {
      color =
        getComputedStyle(stageElement).getPropertyValue("--accent-interface").trim() || "#d2202c";
      if (isReduced) draw(0);
    };
    const themeObserver = new MutationObserver(updateColor);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const shell = stageElement.closest(".app-shell");
    if (shell) themeObserver.observe(shell, { attributes: true, attributeFilter: ["data-pilar"] });
    updateColor();
    fitCanvas();
    const resizeObserver = new ResizeObserver(() => {
      fitCanvas();
      if (isReduced) draw(0);
    });
    resizeObserver.observe(stageElement);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && model && !isReduced && !frame) frame = requestAnimationFrame(draw);
    });
    intersectionObserver.observe(stageElement);

    /** @param {PointerEvent} event */
    const handlePointerDown = (event) => {
      if (!model) return;
      isDragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      velocityX = 0;
      velocityY = 0;
      canvas.setPointerCapture(event.pointerId);
    };
    /** @param {PointerEvent} event */
    const handlePointerMove = (event) => {
      if (!isDragging) return;
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      velocityY = deltaX * DRAG_SENSITIVITY;
      velocityX = deltaY * DRAG_SENSITIVITY;
      rotationY += velocityY;
      rotationX += velocityX;
      if (isReduced) draw(0); // sem laço rodando, o próprio arrasto pede o quadro.
    };
    const handlePointerUp = () => {
      isDragging = false;
      if (isReduced) {
        velocityX = 0;
        velocityY = 0;
      }
    };
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);

    /** @param {number} ms */
    function draw(ms) {
      frame = 0;
      if (!isAlive) return;
      context.clearRect(0, 0, width, height);
      if (model && width && height) {
        const t = ms / 1000;
        const { segments, radius } = model;
        if (!isDragging && !isReduced) {
          rotationX += velocityX;
          rotationY += velocityY;
          velocityX *= FRICTION;
          velocityY *= FRICTION;
        }
        const [ax, ay, az] = isReduced
          ? [0.3 + rotationX, 0.6 + rotationY, 0]
          : [
              Math.sin(t * 0.35) * 0.5 + 0.3 + rotationX,
              t * 0.25 + rotationY,
              Math.cos(t * 0.27) * 0.4,
            ];
        const offsetX = isReduced ? 0 : Math.sin(t * 0.4) * radius * 0.1;
        const offsetY = isReduced ? 0 : Math.sin(t * 0.7) * radius * 0.15;
        // Rotação XYZ do Three (Rx·Ry·Rz), à mão.
        const [sx, cx, sy, cy, sz, cz] = [
          Math.sin(ax),
          Math.cos(ax),
          Math.sin(ay),
          Math.cos(ay),
          Math.sin(az),
          Math.cos(az),
        ];
        // Afasta a câmera até a esfera do modelo (com a folga da flutuação) caber na largura e na altura: nada corta na borda.
        const halfFov = Math.min(FOV, 2 * Math.atan((Math.tan(FOV / 2) * width) / height)) / 2;
        const distance = (radius * 1.05) / Math.sin(halfFov);
        const focalLength = height / 2 / Math.tan(FOV / 2);
        context.strokeStyle = color;
        context.lineWidth = 1 / dpr; // um pixel do aparelho, fino como as linhas do WebGL de antes
        context.beginPath();
        for (let i = 0; i < segments.length; i += 6) {
          const points = [0, 3].map((k) => {
            const [x, y, z] = [segments[i + k], segments[i + k + 1], segments[i + k + 2]];
            const [x1, y1, z1] = [
              cy * cz * x - cy * sz * y + sy * z,
              (cx * sz + sx * sy * cz) * x + (cx * cz - sx * sy * sz) * y - sx * cy * z,
              (sx * sz - cx * sy * cz) * x + (sx * cz + cx * sy * sz) * y + cx * cy * z,
            ];
            const depth = distance - z1;
            return [
              width / 2 + ((x1 + offsetX) * focalLength) / depth,
              height / 2 - ((y1 + offsetY) * focalLength) / depth,
            ];
          });
          context.moveTo(.../** @type {[number, number]} */ (points[0]));
          context.lineTo(.../** @type {[number, number]} */ (points[1]));
        }
        context.stroke();
      }
      if (!isReduced && isVisible) frame = requestAnimationFrame(draw);
    }

    getGlbEdges(file)
      .then((loaded) => {
        if (!isAlive) return;
        model = loaded;
        canvas.dataset.pronto = ""; // entra em fade quando o modelo chega
        frame = requestAnimationFrame(draw); // um quadro sempre, à vista ou não: o resto do laço espera a vista
      })
      .catch(() => {
        /* sem o modelo, fica só o fundo */
      });

    return () => {
      isAlive = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.remove();
    };
  }, [file]);

  // O fundo é o da capa da Home: malha de pontos e triângulos soltos, atrás do modelo. Sem `label`, é
  // puro ornamento atrás de um título que já se explica (o cartaz do Mural da Vibe) — fica fora da leitura.
  return (
    <div
      className={"model-3d " + className}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label || undefined}
    >
      {hasBackground && <CoverBackground />}
      <div className="model-3d-stage" ref={stage} />
    </div>
  );
}

// Rede própria: se o modelo quebra, some só ele; a tela fica.
/** @param {Parameters<typeof Model3DInner>[0]} props */
export const Model3D = (props) => (
  <PieceErrorBoundary>
    <Model3DInner {...props} />
  </PieceErrorBoundary>
);
