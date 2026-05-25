# دليل التثبيت والتشغيل - Clan Creator Studio

## المتطلبات الأساسية

قبل البدء، تأكد من تثبيت البرامج التالية:

- **Node.js** (الإصدار 18 أو أحدث) - [تحميل](https://nodejs.org/)
- **MongoDB** - [تحميل](https://www.mongodb.com/try/download/community)
- **Git** - [تحميل](https://git-scm.com/)

---

## خطوات التثبيت

### 1. تثبيت قاعدة البيانات MongoDB

#### على Windows/Mac:
1. حمل MongoDB Community Server من الرابط أعلاه
2. اتبع خطوات التثبيت
3. شغل MongoDB كخدمة

#### على Linux:
```bash
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 2. تثبيت الباك اند (Backend)

```bash
cd clan-creator-studio/backend

# تثبيت المكتبات
npm install

# إنشاء ملف البيئة
cp .env.example .env

# تعديل ملف .env وإضافة الإعدادات الخاصة بك
# MONGODB_URI=mongodb://localhost:27017/clan-creator-studio
# JWT_SECRET=your-secret-key-here

# تشغيل السيرفر في وضع التطوير
npm run dev
```

السيرفر سيعمل على: `http://localhost:5000`

### 3. تثبيت الفرونت اند (Frontend)

افتح نافذة Terminal جديدة:

```bash
cd clan-creator-studio/frontend

# تثبيت المكتبات
npm install

# تشغيل التطبيق في وضع التطوير
npm run dev
```

التطبيق سيعمل على: `http://localhost:3000`

---

## الاستخدام الأولي

### 1. إنشاء حساب مشرف (Admin/Supervisor)

بعد تشغيل التطبيق:

1. اذهب إلى `http://localhost:3000/register`
2. أنشئ حساب جديد مع اختيار دور **Supervisor** أو **Admin**
3. استخدم هذا الحساب لإدارة الفريق

### 2. إضافة أعضاء الفريق

من خلال لوحة التحكم:
- أضف ستريمرز (Streamers)
- أضف مونتيرز (Editors)
- أضف مصممي الثامنيل (Thumbnail Designers)

---

## هيكل العمل (Workflow)

### دورة حياة المقطع:

1. **الستريمر** يرفع المقطع الخام
   - الحالة: `pending`

2. **المشرف** يراجع ويوزع المهام
   - يُكلف المونتير بالمهمة
   - الحالة: `assigned`

3. **المونتير** يحمل المقطع المعدل
   - الحالة: `thumbnail_needed`

4. **مصمم الثامنيل** يضيف الصورة المصغرة
   - الحالة: `review`

5. **المشرف** يراجع النهائي
   - يوافق: الحالة `approved`
   - يرفض: الحالة `rejected`

6. **الإدمن** ينشر المقطع
   - الحالة: `published`

---

## APIs المتاحة

### المصادقة
- `POST /api/auth/register` - تسجيل مستخدم جديد
- `POST /api/auth/login` - تسجيل الدخول

### المقاطع
- `POST /api/videos/upload` - رفع مقطع (Streamer)
- `GET /api/videos` - قائمة المقاطع
- `PUT /api/videos/:id/edit` - رفع النسخة المعدلة (Editor)
- `PUT /api/videos/:id/thumbnail` - رفع الثامنيل (Designer)
- `PUT /api/videos/:id/review` - مراجعة المقطع (Supervisor)
- `PUT /api/videos/:id/publish` - نشر المقطع (Admin)

### المهام
- `GET /api/tasks` - قائمة المهام
- `POST /api/tasks` - إنشاء مهمة جديدة (Supervisor/Admin)
- `PUT /api/tasks/:id/status` - تحديث حالة المهمة

### الإحصائيات
- `GET /api/stats/dashboard` - إحصائيات لوحة التحكم
- `GET /api/stats/team-performance` - أداء الفريق

---

## حل المشاكل الشائعة

### مشكلة: MongoDB لا يتصل
```bash
# تأكد أن MongoDB يعمل
sudo systemctl status mongod

# أو شغله يدوياً
mongod --dbpath /data/db
```

### مشكلة: Port already in use
```bash
# تغيير المنفذ في backend/.env
PORT=5001

# أو في frontend/vite.config.js
server: { port: 3001 }
```

### مشكلة: npm install يفشل
```bash
# امسح cache وحاول مجدداً
npm cache clean --force
npm install
```

---

## التقنيات المستخدمة

### Backend
- Node.js + Express
- MongoDB + Mongoose
- JWT للمصادقة
- Socket.IO للإشعارات
- Multer لرفع الملفات

### Frontend
- React 18
- Vite
- Tailwind CSS
- React Router
- Axios
- Socket.IO Client

---

## الدعم والمساعدة

للحصول على مساعدة إضافية أو الإبلاغ عن مشاكل:
- راجع ملف `README.md` الرئيسي
- تحقق من السجلات (Logs) في terminal
- تأكد من نسخ `.env` بشكل صحيح

---

**Clan Creator Studio** © 2024 - جميع الحقوق محفوظة
