# ระบบลงเวลาฝึกงาน

หน้าเว็บ React/Vite, backend Node.js/Express และฐานข้อมูล SQLite

## ติดตั้งและเปิดระบบ (Windows PowerShell)

1. ติดตั้ง Node.js รุ่น LTS
2. เปิด PowerShell ในโฟลเดอร์โปรเจกต์ แล้วติดตั้งแพ็กเกจ:

   ```powershell
   npm install
   ```

3. เตรียมค่าตั้งต้น (แนะนำให้กำหนดรหัส admin เองก่อนเริ่มครั้งแรก):

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   แก้ `ADMIN_PASSWORD` กับ `JWT_SECRET` ใน `.env` แล้วบันทึก โดยห้ามส่งไฟล์ `.env` ให้ผู้อื่น

4. เปิด PowerShell สองหน้าต่าง แล้วเปิด backend และ frontend ตามหัวข้อถัดไป
5. เปิด URL ที่ Vite แสดงในหน้าต่าง PowerShell (ปกติ `http://localhost:5173`) แล้วเข้าสู่ระบบด้วยชื่อและรหัสจาก `.env` ค่าเริ่มต้นเมื่อไม่ได้ตั้ง `.env` คือ `admin` / `admin1234`

### แยกเปิด frontend/backend

ถ้าต้องการเห็น log แยกกัน ให้เปิด PowerShell สองหน้าต่าง โดยเข้าโฟลเดอร์โปรเจกต์ทั้งคู่:

```powershell
# หน้าต่างที่ 1: API ที่ http://localhost:4000 (Node.js 20.6 ขึ้นไป)
npm run server
```

```powershell
# หน้าต่างที่ 2: React/Vite ที่ http://localhost:5173
npm run dev
```

frontend ส่ง `/api` ผ่าน proxy ไป backend ที่พอร์ต 4000 อัตโนมัติ หยุดแต่ละหน้าต่างด้วย `Ctrl+C`

## SQLite และ Navicat Lite

คุณสร้างไฟล์ SQLite ใหม่ใน Navicat Lite ได้ แล้วตั้ง `DB_PATH` ให้ backend ชี้ไปยังไฟล์นั้น ตัวอย่าง หากไฟล์อยู่ที่ `D:\InternTrack\internship.sqlite` ให้เขียนใน `.env` เป็น:

```text
DB_PATH=D:/InternTrack/internship.sqlite
DB_AUTO_MIGRATE=true
```

ใช้เครื่องหมาย `/` ในค่า path บน Windows และสร้างโฟลเดอร์ `D:\InternTrack` ก่อนสร้างฐานข้อมูลใน Navicat หากตั้ง `DB_PATH` ไม่ได้ ระบบใช้ `backend/data/internship.sqlite` เป็นค่าเริ่มต้น

### สร้างไฟล์ฐานข้อมูลใน Navicat

1. ใน Navicat Lite เลือก **Connection > SQLite** แล้วเลือกสร้าง database file ใหม่ (ชื่อเมนูอาจต่างกันเล็กน้อยตามรุ่น)
2. บันทึกไฟล์ เช่น `D:\InternTrack\internship.sqlite` แล้วเชื่อมต่อไฟล์นั้น
3. เปิด `.env` และตั้ง `DB_PATH` เป็น path เดียวกับไฟล์ที่เพิ่งสร้าง
4. คง `DB_AUTO_MIGRATE=true` ไว้ แล้วเริ่ม API ด้วย `npm run server`
5. backend จะเชื่อมไฟล์นั้นและสร้างตาราง `users`, `time_entries`, `sessions` ให้อัตโนมัติ จากนั้นใน Navicat กด **Refresh** เพื่อดูตาราง

หรือถ้าต้องการสร้างตารางจาก Navicat เอง ให้เปิดไฟล์ [`backend/schema.sql`](backend/schema.sql) แล้วรันเนื้อหาใน Query Editor กับ connection ที่สร้างไว้ จากนั้นตั้ง `DB_AUTO_MIGRATE=false` ใน `.env` ก่อนรัน backend ระบบจะตรวจว่าตารางจำเป็นมีครบแล้ว จากนั้น backend สร้างบัญชี admin เริ่มต้นให้เอง

SQLite เป็นฐานข้อมูลแบบไฟล์ในเครื่อง จึงไม่ต้องกรอก hostname, port, username หรือรหัสผ่านฐานข้อมูลใน Navicat การเข้าใช้ข้อมูลในแอปควรทำผ่าน API; อย่าแก้/ลบตารางขณะ backend กำลังทำงาน หาก Navicat แจ้งว่าฐานข้อมูลถูกล็อก ให้ปิด connection แล้วลองใหม่หลังหยุด API (SQLite ใช้ WAL ช่วยเรื่องการอ่านพร้อมกัน)

> อย่าเปิดไฟล์ `-wal` หรือ `-shm` เป็นฐานข้อมูลแยก ให้เลือกเฉพาะ `internship.sqlite`

ตรวจการเชื่อมต่อ API และ SQLite ได้ที่ `http://localhost:4000/api/health` ควรเห็น `"database":"connected"` พร้อมรายชื่อตาราง

## ส่วนประกอบหน้าเว็บ

หน้าเว็บแยกไฟล์ใน `src/components/` (เช่น Login, ตาราง, modal, navigation และ dashboard), `src/lib/` (API และ formatters), `src/pages/` (หน้าแอดมินจัดการผู้ใช้) และ `src/App.jsx` สำหรับ state หลัก การเปลี่ยนสีและ responsive layout อยู่ใน `src/styles.css`

จัดบรรทัดไฟล์โค้ดตามรูปแบบเดียวกันด้วย `npm run format` และตรวจรูปแบบด้วย `npm run format:check`

## ข้อมูลสำคัญ

- เพิ่มผู้ใช้และ admin จากหน้า **บัญชีผู้ใช้งาน** หลังเข้าระบบด้วย admin; ไม่มี public signup
- ผู้ฝึกงานลงเวลาเข้า/ออกแล้วรายการจะมีสถานะรออนุมัติ; admin อนุมัติหรือไม่อนุมัติย้อนหลังได้ภายใน 3 วัน และระบบนับชั่วโมงสะสมเฉพาะรายการที่อนุมัติแล้ว
- หน้า **ตั้งค่าการลงเวลา** สำหรับ admin เปิด/ปิดรับเวลาเข้าและตั้งช่วงเวลาที่ลงเวลาเข้าได้ การปิดรับไม่ขวางผู้ที่ลงเวลาเข้าแล้วจากการลงเวลาออก
- ถ้ามีฐานข้อมูลเก่าที่สร้างก่อนระบบอนุมัติ ให้สำรองไฟล์ก่อน จากนั้นคง `DB_AUTO_MIGRATE=true` เพื่อให้ backend เพิ่มคอลัมน์และตารางใหม่อัตโนมัติ
- รหัสผ่านถูกเก็บเป็น bcrypt hash ไม่ได้เก็บเป็นข้อความธรรมดา
- เปลี่ยน `ADMIN_PASSWORD` ใน `.env` จะกำหนดรหัสเริ่มต้นเฉพาะตอนสร้าง admin ครั้งแรกเท่านั้น ถ้าฐานข้อมูลมี admin อยู่แล้ว ให้เปลี่ยนผ่านหน้าแอดมิน หรือจัดการไฟล์ฐานข้อมูลหลังสำรองข้อมูล
- ไฟล์ข้อมูลจริงอยู่ใน `backend/data/` และไม่ถูก commit; สำรอง `internship.sqlite` ก่อนย้ายเครื่องหรือเปลี่ยน schema
- `npm run build` สร้างหน้าเว็บ production ใน `dist/`; `npm start` เปิดเฉพาะ API
- คู่มือโครงสร้างและ API อยู่ใน [backend/README.md](backend/README.md)
