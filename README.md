# Hero VS

เกมต่อสู้ 3D บนเบราว์เซอร์ ใช้ three.js / WebGL โมเดล ฉาก และ shader มาจาก `reference/kite-vs-anvil-film.html`

```
npm install
npm run dev      # เล่นที่ http://localhost:5173
npm test         # ทดสอบ simulation (บอทสู้กันจนจบแมตช์, ความเหมือนกันทุกเครื่อง, คอมโบ)
npm run test:rules  # ทดสอบกฎ Firebase กับ emulator (ต้องมี Java)
npm run build    # ไฟล์พร้อมขึ้นโฮสต์อยู่ใน dist/
```

ตัวช่วยตอนพัฒนา: `?demo=1` ให้บอทเล่นทั้งสองฝั่ง, `?gfx=low|med|high` บังคับระดับกราฟิก, `tools/sheet.js` และ `tools/shots.js` วางเฟรมของท่าเป็น contact sheet, `tools/pair.html` เล่นออนไลน์สองฝั่งในหน้าเดียว (ใช้ emulator และ `VITE_FIREBASE_EMULATOR=1`)

## ลำดับหน้าจอ

หน้าเปิด → (ครั้งแรก) บทฝึก → เมนูหลัก → เลือกตัวละคร → VS → ต่อสู้ → สรุปผล

สถานะ "ผ่านบทฝึกแล้ว" กับค่าตั้งค่าเก็บใน localStorage คีย์ `herovs` ลบคีย์นี้เพื่อดูบทฝึกแบบครั้งแรกอีกครั้ง

## โครงสร้าง

| ที่ | หน้าที่ |
|---|---|
| `src/sim/` | กติกาเกมล้วน ๆ ไม่มี three.js: `moves.js` คือ frame data (ปรับสมดุลที่นี่), `game.js` เดินเกมทีละ tick, `bot.js` บอท, `input.js` รูปแบบ input |
| `src/render/` | อ่าน state แล้ววาด: `anim.js` ท่าทางและฉากไม้ตาย, `fx.js` เอฟเฟกต์, `camera.js`, `view.js` แสงและระดับกราฟิก |
| `src/tutorial.js` | ขั้นตอนบทฝึกและคู่ซ้อม |
| `src/net/` | `rollback.js` เดินเกมออนไลน์และย้อนเฟรม, `online.js` ห้อง จับคู่ WebRTC |
| `src/audio/` | เสียงสังเคราะห์ใน Web Worker |
| `src/controls.js` | รวมคีย์บอร์ด จอย และจอสัมผัสเป็น input เดียว |
| `src/ui/` | HUD และเมนู, `touch.js` ปุ่มบนจอ 6 ปุ่ม (ปัดปุ่มหนักขึ้น = กระโดด, กันแล้วลากไปเบา = ทุ่ม), `glyphs.js` วาดปุ่มตามอุปกรณ์ที่ใช้อยู่ (เขียน `<kbd>J</kbd>` ตามคีย์บอร์ดเสมอ แล้วไฟล์นี้แปลงให้) |

## ออนไลน์

- คัดลอก `.env.example` เป็น `.env` แล้วใส่ค่า Firebase บน Vercel ใช้ Import .env ใน Settings → Environment Variables แล้ว deploy ใหม่
- ใน Firebase ต้องเปิด Realtime Database และ Authentication แบบ Anonymous
- กฎอยู่ใน `database.rules.json` ขึ้นด้วย `firebase deploy --only database` ข้อมูลของเกมอยู่ใต้ `herovs/` เท่านั้น กฎชุดเดิมของโปรเจกต์เก็บไว้ที่ `reference/old-database-rules.json`
- ปุ่มกดส่งตรงระหว่างเบราว์เซอร์ผ่าน WebRTC ถ้าต่อตรงไม่ได้จะผ่าน Realtime Database (หน่วงกว่า)
- แต่ละเครื่องเดินเกมทันทีด้วยปุ่มของตัวเอง เดาปุ่มอีกฝั่ง แล้วย้อนเฟรมแก้เมื่อเดาผิด จึงห้ามใส่เวลา การสุ่ม หรือตรีโกณใน `src/sim/`
- เลือกฮีโร่ซ้ำกันได้ ทั้งกับบอทและออนไลน์ หน้าตาเหมือนกันทั้งคู่ ฝั่งของคุณอยู่ซ้ายเสมอใน HUD (`src/render/twin.js`)
- ออกจากโหมดออนไลน์แล้วจะตัดการเชื่อมต่อ Firebase เองภายใน 20 วินาที เพราะแพ็กเกจฟรีต่อพร้อมกันได้ 100 เครื่อง

## เพิ่มฮีโร่

กติกาอยู่ใน `moves.js` (`CHARS`, `COMBOS`, `PROJ`, `CINE`) โมเดลอยู่ไฟล์ละตัว (`guitar.js`, `chair.js` เป็นตัวอย่าง) แล้วเติมตารางท่าใน `anim.js`, มุมกล้องใน `camera.js`, `cast`/`GLOW`/`faces` ใน `view.js`, ค่าใน `ui.js` กับ `style.css`, คำแปลใน `en.js` และชื่อฮีโร่ใน `database.rules.json` (ต้อง deploy กฎก่อนขึ้นเว็บ)
