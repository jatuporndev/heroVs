# Hero VS

เกมต่อสู้ 3D บนเบราว์เซอร์ ใช้ three.js / WebGL โมเดล ฉาก และ shader มาจาก `reference/kite-vs-anvil-film.html`

```
npm install
npm run dev      # เล่นที่ http://localhost:5173
npm test         # ทดสอบ simulation (บอทสู้กันจนจบแมตช์, ความเหมือนกันทุกเครื่อง, คอมโบ)
npm run build    # ไฟล์พร้อมขึ้นโฮสต์อยู่ใน dist/
```

ตัวช่วยตอนพัฒนา: `?demo=1` ให้บอทเล่นทั้งสองฝั่ง, `?gfx=low|med|high` บังคับระดับกราฟิก, `tools/sheet.js` วางเฟรมของท่าเป็น contact sheet

## ลำดับหน้าจอ

หน้าเปิด → (ครั้งแรก) บทฝึก → เมนูหลัก → เลือกตัวละคร → VS → ต่อสู้ → สรุปผล

สถานะ "ผ่านบทฝึกแล้ว" กับค่าตั้งค่าเก็บใน localStorage คีย์ `herovs` ลบคีย์นี้เพื่อดูบทฝึกแบบครั้งแรกอีกครั้ง

## โครงสร้าง

| ที่ | หน้าที่ |
|---|---|
| `src/sim/` | กติกาเกมล้วน ๆ ไม่มี three.js: `moves.js` คือ frame data (ปรับสมดุลที่นี่), `game.js` เดินเกมทีละ tick, `bot.js` บอท, `input.js` รูปแบบ input |
| `src/render/` | อ่าน state แล้ววาด: `anim.js` ท่าทางและฉากไม้ตาย, `fx.js` เอฟเฟกต์, `camera.js`, `view.js` แสงและระดับกราฟิก |
| `src/tutorial.js` | ขั้นตอนบทฝึกและคู่ซ้อม |
| `src/audio/` | เสียงสังเคราะห์ใน Web Worker |
| `src/ui/` | HUD และเมนู |

## ต่อออนไลน์ด้วย Firebase ทีหลัง

- simulation เดินที่ 60 tick/วินาที ใช้ input เป็นเลขจำนวนเต็ม 1 ตัวต่อคนต่อ tick ไม่ใช้เวลาเครื่อง ไม่สุ่ม และไม่ใช้ตรีโกณระหว่างเกม
- state เป็น JSON ล้วน จึงเก็บและย้อนเฟรม (rollback) ได้ มีเทสต์ยืนยันว่า input เดียวกันให้ผลเดียวกันแม้ผ่าน JSON
- จุดเสียบคือ `src[1]` ใน `src/main.js` (ตอนนี้เป็นบอท) เปลี่ยนเป็นแหล่ง input จากเครือข่าย
- แนะนำใช้ Firebase สำหรับล็อกอิน ห้อง และจับคู่ แล้วส่ง input ระหว่างผู้เล่นผ่าน WebRTC DataChannel โดยใช้ Realtime Database แลก signaling การส่ง input ทุก tick ผ่าน database ตรง ๆ จะหน่วงเกินไปสำหรับเกมต่อสู้
