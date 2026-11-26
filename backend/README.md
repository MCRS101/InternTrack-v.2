# Backend API

Backend ใช้ Node.js + Express และ SQLite ผ่าน `better-sqlite3` ตัว API ทำงานที่ `http://localhost:4000/api`

## โครงสร้าง

```text
backend/
├── server.js                  # เริ่มและปิด HTTP server
├── data/                      # ไฟล์ SQLite ที่สร้างอัตโนมัติ
└── src/
    ├── app.js                 # ประกอบ Express middleware และ routes
    ├── config/                # environment และการเปิดฐานข้อมูล/สร้าง schema
    ├── routes/                 # กำหนด endpoint และ middleware ของ route
    ├── controllers/            # รับ request และส่ง response
    ├── services/               # กฎธุรกิจและตรวจสอบข้อมูล
    ├── repositories/           # คำสั่ง SQL และการเข้าถึง SQLite
    ├── middleware/             # ตรวจ token, role และ error
    └── utils/                  # helper และ HTTP error
```

## API หลัก

| Method | Path | สิทธิ์ | ใช้ทำอะไร |
|---|---|---|---|
| GET | `/api/health` | สาธารณะ | ตรวจว่า API ทำงาน |
| POST | `/api/auth/login` | สาธารณะ | เข้าสู่ระบบ |
| GET | `/api/auth/me` | เข้าสู่ระบบ | อ่านบัญชีปัจจุบัน |
| POST | `/api/auth/logout` | เข้าสู่ระบบ | ออกจากระบบ |
| GET | `/api/dashboard` | เข้าสู่ระบบ | สรุปข้อมูลตาม role |
| GET/POST | `/api/users` | Admin | ดู/สร้างบัญชี |
| PATCH | `/api/users/:id` | Admin | แก้ข้อมูล/เปิดปิดบัญชี |
| PUT | `/api/users/:id/password` | Admin | ตั้งรหัสผ่านใหม่ |
| GET | `/api/entries?month=YYYY-MM` | เข้าสู่ระบบ | ดูประวัติลงเวลา |
| POST | `/api/entries/clock-in` | User | ลงเวลาเข้า |
| POST | `/api/entries/clock-out` | User | ลงเวลาออก |
| POST | `/api/entries/:id/approve` | Admin | อนุมัติรายการที่ลงเวลาครบแล้ว ภายใน 3 วัน |
| POST | `/api/entries/:id/reject` | Admin | ไม่อนุมัติรายการ ภายใน 3 วัน |
| GET/PATCH | `/api/settings` | Admin | ดู/เปลี่ยนสถานะและช่วงเวลารับลงเวลา |

API ที่ต้องเข้าสู่ระบบส่ง header `Authorization: Bearer <token>`

การอนุมัติเปลี่ยน `approval_status` ใน `time_entries`; คำนวณชั่วโมงสะสมเฉพาะแถวที่ `approved` เท่านั้น รายการเก่าที่มีอยู่ก่อนเพิ่ม approval จะถูกย้ายเป็น `approved` เพื่อรักษายอดเดิม ส่วนรายการใหม่เริ่มเป็น `pending`
