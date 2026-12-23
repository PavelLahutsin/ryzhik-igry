import type { PictureArt } from "../pictures";

/** Traced lines and colour: r1–r12. Loaded on demand (see ../load.ts). */
const art: Record<string, PictureArt> = {
 "r1": {
  "strokes": [
   "M100 58 A42 42 0 1 1 99.9 58",
   "M100 40 V16",
   "M142 58 L159 41",
   "M160 100 H184",
   "M142 142 L159 159",
   "M100 160 V184",
   "M58 142 L41 159",
   "M40 100 H16",
   "M58 58 L41 41"
  ],
  "fill": "<circle cx=\"100\" cy=\"100\" r=\"42\" fill=\"#ffd54a\"/><circle cx=\"86\" cy=\"94\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"87.5\" cy=\"92.5\" r=\"1.6\" fill=\"#fff\"/><circle cx=\"114\" cy=\"94\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"115.5\" cy=\"92.5\" r=\"1.6\" fill=\"#fff\"/><path d=\"M84 114 Q 100 128 116 114\" fill=\"none\" stroke=\"#3b2e25\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"76\" cy=\"110\" r=\"6\" fill=\"#f58fb4\" opacity=\".6\"/><circle cx=\"124\" cy=\"110\" r=\"6\" fill=\"#f58fb4\" opacity=\".6\"/>"
 },
 "r2": {
  "strokes": [
   "M100 40 A60 60 0 1 1 99.9 40",
   "M42 100 Q 100 140 158 100"
  ],
  "fill": "<circle cx=\"100\" cy=\"100\" r=\"60\" fill=\"#e8463a\"/><path d=\"M42 100 Q 100 140 158 100 Q 150 150 100 160 Q 50 150 42 100 Z\" fill=\"#ffc94a\"/><ellipse cx=\"78\" cy=\"70\" rx=\"10\" ry=\"16\" fill=\"#fff\" opacity=\".5\"/>"
 },
 "r3": {
  "strokes": [
   "M100 30 C 140 30 152 66 152 88 C 152 118 126 140 100 140 C 74 140 48 118 48 88 C 48 66 60 30 100 30",
   "M100 140 C 88 158 112 170 100 190"
  ],
  "fill": "<path d=\"M100 30 C 140 30 152 66 152 88 C 152 118 126 140 100 140 C 74 140 48 118 48 88 C 48 66 60 30 100 30 Z\" fill=\"#f58fb4\"/><ellipse cx=\"80\" cy=\"64\" rx=\"9\" ry=\"16\" fill=\"#fff\" opacity=\".6\"/>"
 },
 "r4": {
  "strokes": [
   "M50 130 C 24 130 24 94 50 94 C 50 64 90 56 104 80 C 120 56 166 64 156 100 C 182 100 182 130 156 130 H50",
   "M72 150 L64 176",
   "M102 150 L94 176",
   "M132 150 L124 176"
  ],
  "fill": "<path d=\"M50 130 C 24 130 24 94 50 94 C 50 64 90 56 104 80 C 120 56 166 64 156 100 C 182 100 182 130 156 130 Z\" fill=\"#e3f5ff\"/><circle cx=\"88\" cy=\"108\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"89.5\" cy=\"106.5\" r=\"1.6\" fill=\"#fff\"/><circle cx=\"120\" cy=\"108\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"121.5\" cy=\"106.5\" r=\"1.6\" fill=\"#fff\"/><path d=\"M96 120 q8 6 16 0\" fill=\"none\" stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
 },
 "r5": {
  "strokes": [
   "M36 100 C 60 58 122 58 150 100 C 122 142 60 142 36 100",
   "M150 100 L184 74 L184 126 L150 100"
  ],
  "fill": "<path d=\"M150 100 L184 74 L184 126 Z\" fill=\"#f5a623\"/><path d=\"M36 100 C 60 58 122 58 150 100 C 122 142 60 142 36 100 Z\" fill=\"#ffb347\"/><circle cx=\"64\" cy=\"94\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"65.5\" cy=\"92.5\" r=\"1.6\" fill=\"#fff\"/><path d=\"M96 76 C 106 88 106 112 96 124\" fill=\"none\" stroke=\"#e8822a\" stroke-width=\"4\"/>"
 },
 "r6": {
  "strokes": [
   "M98 96 C 70 44 26 50 32 86 C 26 124 70 132 98 106",
   "M102 96 C 130 44 174 50 168 86 C 174 124 130 132 102 106",
   "M100 66 V146"
  ],
  "fill": "<path d=\"M98 96 C 70 44 26 50 32 86 C 26 124 70 132 98 106 Z\" fill=\"#f58fb4\"/><path d=\"M102 96 C 130 44 174 50 168 86 C 174 124 130 132 102 106 Z\" fill=\"#f58fb4\"/><circle cx=\"62\" cy=\"84\" r=\"11\" fill=\"#fff\"/><circle cx=\"138\" cy=\"84\" r=\"11\" fill=\"#fff\"/><circle cx=\"70\" cy=\"114\" r=\"7\" fill=\"#ffc94a\"/><circle cx=\"130\" cy=\"114\" r=\"7\" fill=\"#ffc94a\"/><ellipse cx=\"100\" cy=\"112\" rx=\"9\" ry=\"34\" fill=\"#7a4a9e\"/><circle cx=\"100\" cy=\"70\" r=\"12\" fill=\"#7a4a9e\"/><circle cx=\"95\" cy=\"68\" r=\"3\" fill=\"#3b2e25\"/><circle cx=\"95.9\" cy=\"67.1\" r=\"0.96\" fill=\"#fff\"/><circle cx=\"105\" cy=\"68\" r=\"3\" fill=\"#3b2e25\"/><circle cx=\"105.9\" cy=\"67.1\" r=\"0.96\" fill=\"#fff\"/><path d=\"M96 60 L 86 44 M104 60 L 114 44\" stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linecap=\"round\"/><circle cx=\"86\" cy=\"44\" r=\"4\" fill=\"#3b2e25\"/><circle cx=\"114\" cy=\"44\" r=\"4\" fill=\"#3b2e25\"/>"
 },
 "r7": {
  "strokes": [
   "M40 150 C 32 140 30 132 36 126 L28 112 L44 110 L40 92 L58 96 L62 76 L78 86 L88 66 L100 82 L114 68 L120 90",
   "M120 90 C 140 92 158 106 172 120 C 180 128 178 136 168 138 C 158 140 150 152 134 156 H48 C 44 156 42 154 40 150"
  ],
  "fill": "<path d=\"M40 150 C 32 140 30 132 36 126 L28 112 L44 110 L40 92 L58 96 L62 76 L78 86 L88 66 L100 82 L114 68 L120 90 C 140 92 158 106 172 120 C 180 128 178 136 168 138 C 158 140 150 152 134 156 H48 C 44 156 42 154 40 150 Z\" fill=\"#9a5f30\"/><path d=\"M58 112 L66 102 M78 104 L86 92 M98 98 L104 88 M70 128 L78 118 M92 120 L98 110\" stroke=\"#6e4020\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M120 90 C 140 92 158 106 172 120 C 180 128 178 136 168 138 C 158 140 150 152 134 156 H118 C 104 134 106 106 120 90 Z\" fill=\"#f3d3a6\"/><circle cx=\"174\" cy=\"126\" r=\"7\" fill=\"#3b2e25\"/><circle cx=\"146\" cy=\"112\" r=\"6\" fill=\"#3b2e25\"/><circle cx=\"147.8\" cy=\"110.2\" r=\"1.92\" fill=\"#fff\"/><circle cx=\"146\" cy=\"134\" r=\"6\" fill=\"#f58fb4\" opacity=\".55\"/><path d=\"M152 140 Q 158 145 164 140\" fill=\"none\" stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linecap=\"round\"/><ellipse cx=\"66\" cy=\"158\" rx=\"12\" ry=\"6\" fill=\"#6e4020\"/><ellipse cx=\"124\" cy=\"158\" rx=\"12\" ry=\"6\" fill=\"#6e4020\"/><circle cx=\"80\" cy=\"60\" r=\"16\" fill=\"#e8463a\"/><path d=\"M80 44 q4 -8 12 -8 q-4 8 -12 8\" fill=\"#3f8f2c\"/><ellipse cx=\"74\" cy=\"54\" rx=\"4\" ry=\"6\" fill=\"#fff\" opacity=\".5\"/>"
 },
 "r8": {
  "strokes": [
   "M94 64 A46 46 0 1 1 93.9 64",
   "M96 110 C 96 102 108 102 108 112 C 108 124 90 128 84 114 C 76 96 100 84 116 96 C 134 110 124 140 98 142 C 70 144 56 116 70 94",
   "M24 162 H140 C 162 162 178 150 178 128 C 178 108 164 98 152 102 C 140 106 140 124 138 140"
  ],
  "fill": "<path d=\"M24 162 H140 C 162 162 178 150 178 128 C 178 108 164 98 152 102 C 140 106 140 124 138 140 L 60 148 C 40 150 26 154 24 162 Z\" fill=\"#f7d98c\"/><path d=\"M150 102 L142 74 M166 104 L176 76\" stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linecap=\"round\"/><circle cx=\"142\" cy=\"72\" r=\"6\" fill=\"#ffb23f\"/><circle cx=\"176\" cy=\"74\" r=\"6\" fill=\"#ffb23f\"/><circle cx=\"94\" cy=\"110\" r=\"46\" fill=\"#f2a04f\"/><path d=\"M94 64 A46 46 0 0 1 140 110\" fill=\"none\" stroke=\"#ffc985\" stroke-width=\"8\" stroke-linecap=\"round\" opacity=\".7\"/><circle cx=\"162\" cy=\"120\" r=\"5\" fill=\"#3b2e25\"/><circle cx=\"163.5\" cy=\"118.5\" r=\"1.6\" fill=\"#fff\"/><circle cx=\"168\" cy=\"138\" r=\"5\" fill=\"#f58fb4\" opacity=\".55\"/><path d=\"M154 140 Q 160 145 166 140\" fill=\"none\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linecap=\"round\"/>"
 },
 "r9": {
  "strokes": [
   "M30 140 V116 C 30 108 36 104 42 104 H60 L76 78 H130 L148 104 H160 C 168 104 172 110 172 118 V140 H30",
   "M70 124 A16 16 0 1 1 69.9 124",
   "M134 124 A16 16 0 1 1 133.9 124"
  ],
  "fill": "<path d=\"M30 140 V116 C 30 108 36 104 42 104 H60 L76 78 H130 L148 104 H160 C 168 104 172 110 172 118 V140 Z\" fill=\"#e8463a\"/><path d=\"M82 102 L 92 86 H 104 V 102 Z M112 102 V86 H126 L 136 102 Z\" fill=\"#cfeefc\"/><circle cx=\"70\" cy=\"140\" r=\"16\" fill=\"#3b2e25\"/><circle cx=\"134\" cy=\"140\" r=\"16\" fill=\"#3b2e25\"/><circle cx=\"70\" cy=\"140\" r=\"6\" fill=\"#ccc\"/><circle cx=\"134\" cy=\"140\" r=\"6\" fill=\"#ccc\"/>"
 },
 "r10": {
  "strokes": [
   "M52 100 V170 H148 V100",
   "M40 106 L100 50 L160 106",
   "M88 170 V134 H112 V170"
  ],
  "fill": "<rect x=\"128\" y=\"56\" width=\"14\" height=\"28\" fill=\"#9b6a3c\"/><path d=\"M52 100 V170 H148 V100 L100 58 Z\" fill=\"#ffe1a8\"/><path d=\"M40 106 L100 50 L160 106 Z\" fill=\"#e8463a\"/><rect x=\"88\" y=\"134\" width=\"24\" height=\"36\" fill=\"#9b6a3c\"/><rect x=\"62\" y=\"116\" width=\"18\" height=\"18\" fill=\"#ffd54a\" stroke=\"#3b2e25\" stroke-width=\"3\"/><rect x=\"120\" y=\"116\" width=\"18\" height=\"18\" fill=\"#ffd54a\" stroke=\"#3b2e25\" stroke-width=\"3\"/>"
 },
 "r11": {
  "strokes": [
   "M100 190 V108",
   "M100 80 C 70 40 130 40 100 80 C 140 50 150 110 100 80 C 130 120 70 120 100 80 C 50 110 60 50 100 80",
   "M100 160 C 76 156 62 140 70 132 C 84 130 98 144 100 160"
  ],
  "fill": "<path d=\"M100 160 C 76 156 62 140 70 132 C 84 130 98 144 100 160 Z\" fill=\"#6fbf4a\"/><circle cx=\"100\" cy=\"56\" r=\"18\" fill=\"#f58fb4\"/><circle cx=\"124\" cy=\"80\" r=\"18\" fill=\"#f58fb4\"/><circle cx=\"100\" cy=\"104\" r=\"18\" fill=\"#f58fb4\"/><circle cx=\"76\" cy=\"80\" r=\"18\" fill=\"#f58fb4\"/><circle cx=\"100\" cy=\"80\" r=\"13\" fill=\"#ffc94a\"/>"
 },
 "r12": {
  "strokes": [
   "M36 130 H164 L142 162 H58 L36 130",
   "M100 130 V36 L152 114 H100"
  ],
  "fill": "<path d=\"M36 130 H164 L142 162 H58 Z\" fill=\"#3a8fd4\"/><path d=\"M100 36 L152 114 H100 Z\" fill=\"#fff\"/><circle cx=\"78\" cy=\"146\" r=\"5\" fill=\"#fff\"/><circle cx=\"100\" cy=\"146\" r=\"5\" fill=\"#fff\"/><circle cx=\"122\" cy=\"146\" r=\"5\" fill=\"#fff\"/><path d=\"M10 176 q15 -10 30 0 t30 0 t30 0 t30 0 t30 0 t30 0\" fill=\"none\" stroke=\"#6db3d4\" stroke-width=\"5\" stroke-linecap=\"round\"/>"
 }
};

export default art;
