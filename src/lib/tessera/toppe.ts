/**
 * Le toppe dei paesi: un disegno per ogni mercato, con qualcosa che chi è del posto riconosce subito.
 * Tracciati SVG in uno spazio 200x200. La chiave è lo slug del mercato (src/data/markets.ts);
 * per le tappe speciali in altri paesi si usa "furgone".
 */
export type Filo = "oro" | "oroScuro" | "crema" | "nero" | "grigio";

/** Una zona riempita (d, con l'angolo dei punti in radianti) oppure una linea ricamata. */
export type Zona =
  { d: string; filo: Filo; angolo: number } | { linea: string; filo: Filo; spesso: number };

export type Toppa = {
  /** cosa si vede, per chi usa un lettore di schermo */
  soggetto: string;
  sagoma: string;
  fondo: Filo;
  bordo: Filo;
  zone: Zona[];
  /** fascia con il nome: da che altezza a che altezza */
  fascia: [number, number];
  filoFascia: Filo;
  filoNome: Filo;
  largoNome: number;
};

const cerchio = (x: number, y: number, r: number) =>
  `M${x - r} ${y} A${r} ${r} 0 1 1 ${x + r} ${y} A${r} ${r} 0 1 1 ${x - r} ${y} Z`;

/** Bordo a festone, come un rosone di carnevale. */
const festone = (petali: number, r: number, gobba: number) => {
  let d = "";
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2 - Math.PI / 2;
    const rr = r + gobba * Math.abs(Math.sin((a * petali) / 2));
    d += `${i ? "L" : "M"}${(100 + rr * Math.cos(a)).toFixed(1)} ${(100 + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};

export const TOPPE: Record<string, Toppa> = {
  // il fischietto in terracotta a forma di gallo
  rutigliano: {
    soggetto: "il fischietto di terracotta a forma di gallo",
    sagoma: cerchio(100, 100, 86),
    fondo: "crema",
    bordo: "oroScuro",
    zone: [
      {
        d: "M118 92 C130 84 136 66 130 40 C146 44 152 54 152 62 C158 56 166 60 168 70 C172 92 156 116 128 122 Z",
        filo: "nero",
        angolo: 1.1,
      },
      {
        d: "M136 48 C146 62 146 84 130 100 L124 92 C134 80 138 64 136 48 Z",
        filo: "oroScuro",
        angolo: 0.2,
      },
      {
        d: "M58 122 C52 102 58 90 66 78 C62 64 66 48 80 45 C94 44 101 54 100 66 C102 80 116 86 130 84 C136 98 132 114 122 124 Z",
        filo: "oro",
        angolo: 0.9,
      },
      {
        d: "M69 50 C62 40 70 32 77 39 C77 27 89 26 90 37 C98 31 105 41 97 50 C88 44 78 44 69 50 Z",
        filo: "nero",
        angolo: 1.4,
      },
      { d: "M67 54 L47 62 L67 68 Z", filo: "oroScuro", angolo: 0 },
      { d: "M69 69 C62 76 64 88 72 86 C78 82 76 74 74 69 Z", filo: "nero", angolo: 1.4 },
      { d: "M84 94 C98 84 118 90 126 98 C116 114 94 114 84 94 Z", filo: "crema", angolo: 0.3 },
      { linea: "M92 99 C102 96 110 98 118 102", filo: "oroScuro", spesso: 3 },
      { d: cerchio(80, 59, 4.4), filo: "nero", angolo: 0 },
      { d: "M62 120 H124 L131 133 H55 Z", filo: "nero", angolo: 1.57 },
    ],
    fascia: [133, 158],
    filoFascia: "oro",
    filoNome: "nero",
    largoNome: 112,
  },
  // la noce, che dà il nome al paese nel suo stemma
  noci: {
    soggetto: "una noce con le foglie",
    sagoma:
      "M56 16 H144 Q152 16 157 23 L188 92 Q191 100 188 108 L157 177 Q152 184 144 184 H56 Q48 184 43 177 L12 108 Q9 100 12 92 L43 23 Q48 16 56 16 Z",
    fondo: "nero",
    bordo: "oro",
    zone: [
      { d: "M101 44 C92 24 68 20 50 32 C62 50 86 56 101 44 Z", filo: "crema", angolo: 0.9 },
      { d: "M99 44 C108 24 132 20 150 32 C138 50 114 56 99 44 Z", filo: "crema", angolo: -0.9 },
      { linea: "M98 43 C86 35 72 32 58 33", filo: "grigio", spesso: 2.6 },
      { linea: "M102 43 C114 35 128 32 142 33", filo: "grigio", spesso: 2.6 },
      { d: "M100 42 C74 42 54 62 56 88 C58 112 78 129 100 131 Z", filo: "oro", angolo: 0.5 },
      { d: "M100 42 C126 42 146 62 144 88 C142 112 122 129 100 131 Z", filo: "oro", angolo: -0.5 },
      { linea: "M88 54 C74 60 74 72 84 76 C94 82 86 92 76 92", filo: "oroScuro", spesso: 4 },
      { linea: "M68 78 C62 88 68 100 78 104 C88 108 86 118 90 122", filo: "oroScuro", spesso: 4 },
      { linea: "M112 54 C126 60 126 72 116 76 C106 82 114 92 124 92", filo: "oroScuro", spesso: 4 },
      {
        linea: "M132 78 C138 88 132 100 122 104 C112 108 114 118 110 122",
        filo: "oroScuro",
        spesso: 4,
      },
      { linea: "M100 43 V131", filo: "nero", spesso: 6 },
    ],
    fascia: [138, 166],
    filoFascia: "crema",
    filoNome: "nero",
    largoNome: 92,
  },
  // la maschera del Carnevale
  putignano: {
    soggetto: "la maschera del Carnevale",
    sagoma: festone(14, 80, 9),
    fondo: "oro",
    bordo: "crema",
    zone: [
      {
        d: "M108 88 C108 58 132 36 152 48 C166 57 164 72 158 84 L150 82 C150 70 140 68 134 74 C129 79 128 84 128 88 Z",
        filo: "nero",
        angolo: 0.8,
      },
      {
        d: "M92 88 C92 58 68 36 48 48 C34 57 36 72 42 84 L50 82 C50 70 60 68 66 74 C71 79 72 84 72 88 Z",
        filo: "nero",
        angolo: -0.8,
      },
      { d: "M76 88 C78 62 90 46 100 28 C110 46 122 62 124 88 Z", filo: "crema", angolo: 1.4 },
      { d: cerchio(100, 27, 7.5), filo: "oroScuro", angolo: 0.3 },
      { d: cerchio(46, 89, 7), filo: "oroScuro", angolo: 0.3 },
      { d: cerchio(154, 89, 7), filo: "oroScuro", angolo: 0.3 },
      {
        d: "M70 86 H130 C132 112 118 132 100 135 C82 132 68 112 70 86 Z",
        filo: "crema",
        angolo: 0.1,
      },
      { linea: "M68 86 C88 80 112 80 132 86", filo: "oroScuro", spesso: 7 },
      {
        d: "M71 94 C82 88 94 92 100 97 C106 92 118 88 129 94 C128 110 110 113 100 104 C90 113 72 110 71 94 Z",
        filo: "nero",
        angolo: 1.2,
      },
      { d: "M79 98 C84 95 90 97 92 101 C87 104 81 103 79 98 Z", filo: "crema", angolo: 0 },
      { d: "M121 98 C116 95 110 97 108 101 C113 104 119 103 121 98 Z", filo: "crema", angolo: 0 },
      { linea: "M85 119 C93 127 107 127 115 119", filo: "nero", spesso: 4.4 },
    ],
    fascia: [139, 165],
    filoFascia: "nero",
    filoNome: "crema",
    largoNome: 98,
  },
  // Lama Monachile: le case sulla scogliera, il ponte e il mare
  polignano: {
    soggetto: "la scogliera con le case e il ponte sul mare",
    sagoma: "M18 98 A82 82 0 0 1 182 98 V170 Q182 182 170 182 H30 Q18 182 18 170 Z",
    fondo: "crema",
    bordo: "oro",
    zone: [
      { d: cerchio(100, 56, 19), filo: "oro", angolo: 0.7 },
      {
        d: "M50 80 H150 V90 H136 C134 104 128 112 128 126 H120 C120 106 112 98 100 98 C88 98 80 106 80 126 H72 C72 112 66 104 64 90 H50 Z",
        filo: "oroScuro",
        angolo: 0,
      },
      {
        d: "M10 146 V66 H28 V56 H44 V68 H58 C56 80 66 86 62 98 C58 110 70 118 66 146 Z",
        filo: "nero",
        angolo: 1.35,
      },
      {
        d: "M190 146 V60 H170 V50 H154 V64 H142 C146 78 134 86 139 100 C143 112 130 120 135 146 Z",
        filo: "nero",
        angolo: 1.75,
      },
      {
        d: "M32 64 h6 v8 h-6 Z M46 76 h6 v8 h-6 Z M30 80 h6 v8 h-6 Z M160 58 h6 v8 h-6 Z M148 72 h6 v8 h-6 Z M164 76 h6 v8 h-6 Z",
        filo: "oro",
        angolo: 0,
      },
      { linea: "M66 122 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0 t10 0", filo: "oro", spesso: 4.6 },
      { linea: "M66 133 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0 t10 0", filo: "oroScuro", spesso: 4.6 },
    ],
    fascia: [142, 170],
    filoFascia: "nero",
    filoNome: "oro",
    largoNome: 132,
  },
  // il castello con le torri
  conversano: {
    soggetto: "il castello con le torri",
    sagoma:
      "M26 20 H174 Q184 20 184 30 V96 C184 142 150 172 100 188 C50 172 16 142 16 96 V30 Q16 20 26 20 Z",
    fondo: "nero",
    bordo: "crema",
    zone: [
      { d: "M136 34 A15 15 0 1 0 151 56 A12.5 12.5 0 0 1 136 34 Z", filo: "oro", angolo: 0.8 },
      {
        d: "M70 128 V80 H79 V88 H88 V80 H97 V88 H106 V80 H115 V88 H124 V128 Z",
        filo: "oro",
        angolo: 1.3,
      },
      {
        d: "M40 128 V62 H35 V44 H44 V51 H53 V44 H62 V51 H71 V44 H80 V62 H75 V128 Z",
        filo: "crema",
        angolo: 1.57,
      },
      {
        d: "M122 128 V80 H117 V66 H125 V72 H133 V66 H141 V72 H149 V66 H157 V80 H153 V128 Z",
        filo: "crema",
        angolo: 1.57,
      },
      { d: "M89 128 V110 A9 9 0 0 1 107 110 V128 Z", filo: "nero", angolo: 0 },
      {
        d: "M54 74 h7 v14 h-7 Z M54 100 h7 v14 h-7 Z M134 90 h7 v13 h-7 Z",
        filo: "nero",
        angolo: 0,
      },
      { linea: "M36 62 H79", filo: "oroScuro", spesso: 3.6 },
      { linea: "M118 80 H156", filo: "oroScuro", spesso: 3.6 },
    ],
    fascia: [128, 154],
    filoFascia: "oro",
    filoNome: "nero",
    largoNome: 118,
  },
  // le grotte
  "castellana-grotte": {
    soggetto: "le stalattiti delle grotte",
    sagoma:
      "M64 14 H136 Q142 14 147 18 L182 53 Q186 58 186 64 V136 Q186 142 182 147 L147 182 Q142 186 136 186 H64 Q58 186 53 182 L18 147 Q14 142 14 136 V64 Q14 58 18 53 L53 18 Q58 14 64 14 Z",
    fondo: "oro",
    bordo: "crema",
    zone: [
      { d: cerchio(100, 90, 34), filo: "crema", angolo: 0.4 },
      {
        d: "M10 10 H190 V70 L176 62 L168 96 L158 54 L146 50 L137 78 L128 44 L112 40 L103 68 L93 41 L78 44 L69 90 L58 50 L46 54 L37 80 L28 60 L10 68 Z",
        filo: "nero",
        angolo: 1.57,
      },
      {
        d: "M44 14 L50 40 L57 14 Z M108 14 L114 34 L121 14 Z M150 20 L155 44 L162 24 Z M80 14 L84 30 L90 14 Z",
        filo: "oroScuro",
        angolo: 1.57,
      },
      {
        d: "M10 146 V128 L26 124 L36 98 L47 128 L60 132 L70 110 L80 134 L98 136 L107 100 L118 134 L130 132 L139 116 L148 128 L160 92 L172 126 L190 130 V146 Z",
        filo: "nero",
        angolo: 1.57,
      },
      { linea: "M107 108 L111 130", filo: "oroScuro", spesso: 3.4 },
      { linea: "M160 101 L165 124", filo: "oroScuro", spesso: 3.4 },
      { linea: "M36 106 L40 124", filo: "oroScuro", spesso: 3.4 },
    ],
    fascia: [138, 166],
    filoFascia: "crema",
    filoNome: "nero",
    largoNome: 124,
  },
  // tappe speciali in altri paesi
  furgone: {
    soggetto: "il furgone",
    sagoma:
      "M32 40 H168 Q184 40 184 56 V150 Q184 166 168 166 H32 Q16 166 16 150 V56 Q16 40 32 40 Z",
    fondo: "nero",
    bordo: "oro",
    zone: [
      { d: "M34 108 V62 Q34 54 42 54 H124 V108 Z", filo: "crema", angolo: 0.2 },
      {
        d: "M128 58 H142 Q150 58 154 66 L162 84 Q168 86 168 94 V108 H128 Z",
        filo: "crema",
        angolo: 1.3,
      },
      { d: "M134 65 H143 L152 84 H134 Z", filo: "nero", angolo: 0 },
      { linea: "M36 90 H166", filo: "oro", spesso: 7 },
      { d: cerchio(62, 110, 12), filo: "oroScuro", angolo: 0.6 },
      { d: cerchio(144, 110, 12), filo: "oroScuro", angolo: 0.6 },
      { d: cerchio(62, 110, 5), filo: "crema", angolo: 0 },
      { d: cerchio(144, 110, 5), filo: "crema", angolo: 0 },
    ],
    fascia: [128, 154],
    filoFascia: "oro",
    filoNome: "nero",
    largoNome: 144,
  },
};
