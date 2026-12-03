# UI Design Prompts — Google Stitch

High-fidelity screens are generated with [Google Stitch](https://stitch.withgoogle.com) from the prompts below.
Keeping prompts in the repo makes the design **reproducible**: anyone can regenerate or iterate on a screen.

Every screen prompt starts with the shared **Design System brief**, so all screens stay consistent.

## Design System brief (prefix for every prompt)

```
Brand: "AL TAMAYOZ" — professional home services company in Asir, Saudi Arabia
(cleaning, pest control, pigeon-repellent installation).
Language: Arabic, full RTL layout. Brand name stays in English Latin letters.
Font: IBM Plex Sans Arabic. Headings semibold, body regular.
Colors: primary teal #0B7A63, primary light #10957A, primary soft background #E2F3EE,
accent gold #B9862A (offers, ratings only), background #F6F8F7, surface white,
text #13201B, muted text #5D6D67, borders #E1E7E4.
Status colors: New = blue, Confirmed = violet, On the way = amber, In progress = gold,
Completed = teal, Cancelled = red-orange. Status shown as soft pill badges.
Shape: 16px rounded cards, 12px rounded inputs and buttons, subtle shadows, generous whitespace.
Style: clean, trustworthy, modern, fresh — like a premium Saudi service app. No stock-photo clutter;
use simple line icons and soft illustrations. Prices in SAR as "450 ر.س".
```

## Customer mobile app (iPhone, 390×844)

| # | Screen | Prompt (after the brief) |
|---|---|---|
| M1 | Splash / Onboarding | Onboarding screen with brand logo "AL TAMAYOZ", a soft illustration of a clean home, headline "بيتك نظيف وآمن", short subtitle, page dots, primary button "ابدأ الآن" and text link "تصفح الخدمات بدون تسجيل". |
| M2 | Login (phone) | Login screen: title "تسجيل الدخول", subtitle "أدخل رقم جوالك وهنرسل لك رمز تحقق", phone input with Saudi flag and +966 prefix, primary button "إرسال الرمز", small privacy policy note at bottom. |
| M3 | OTP verification | 6-digit OTP input boxes, text "أرسلنا رمزاً إلى 05XXXXX567", countdown "إعادة الإرسال بعد 0:45", primary button "تأكيد", link "تغيير الرقم". |
| M4 | Home | Teal gradient header with logo, city selector pill "📍 أبها", greeting "أهلاً عبدالله"; floating search bar; promo banner (gold accent) "خصم 15% على أول طلب تنظيف"; category chips (الكل، التنظيف، مكافحة الحشرات، طارد الحمام); 2-column grid of service cards: تنظيف المنازل والفلل (يبدأ من 450 ر.س), تنظيف الشقق (250), تنظيف المجالس والكنب (150), تنظيف السجاد (120), تنظيف وتعقيم الخزانات (150), مكافحة الحشرات (180), تركيب طارد الحمام (معاينة مجانية); bottom tab bar: الرئيسية، طلباتي، حسابي. |
| M5 | Service details | Service "تنظيف وتعقيم الخزانات": hero with icon, description, feature tags (تعقيم معتمد، فحص التسريب، ضمان), section "نوع الخزان" with radio option cards and prices (خزان علوي 150 ر.س, أرضي حتى 10 م³ 300 ر.س, أرضي أكبر 450 ر.س), trust row (ضمان، دفع بعد الخدمة), sticky bottom bar with estimated total and button "احجز الآن". |
| M6 | Booking details | Step indicator (1 الموعد والموقع / 2 الدفع / 3 التأكيد); booking summary card; city dropdown; district input; small map preview with pin; horizontal day picker (اليوم، بكرة، ...); time slot chips grid (8:00 ص ... 8:00 م) with one disabled; notes textarea; sticky button "متابعة". |
| M7 | Payment & review | Order summary (service, option, city, date/time, address), payment method cards (كاش عند الخدمة، مدى، Apple Pay، STC Pay) with one selected, price breakdown (السعر، ضريبة القيمة المضافة 15%، الإجمالي), button "تأكيد الطلب". |
| M8 | Booking success | Large success check in soft teal circle, title "تم استلام طلبك", order number "TM-1041", summary card, buttons "متابعة الطلب" and "العودة للرئيسية". |
| M9 | My orders | Title "طلباتي", tabs (الحالية / السابقة), order cards with service icon, name, order number, date/time, city, status pill, mini 5-step progress bar; one completed card with "قيّم الخدمة" stars. |
| M10 | Order tracking | Order details: status pill, vertical timeline (تم استلام الطلب ✓، تم التأكيد ✓، الفريق في الطريق ● current، جاري التنفيذ، مكتمل) with times, assigned team card "فريق مكافحة 1" with call button, address with map, price, button "إلغاء الطلب" (disabled with hint). |
| M11 | Rate service | Bottom sheet: "كيف كانت تجربتك؟", 5 large gold stars, quick tags (في الموعد، نظافة ممتازة، تعامل راقي), comment box, button "إرسال التقييم". |
| M12 | Account | Profile header (name, phone), list: عناويني، طرق الدفع، العروض، اللغة (العربية/English)، تواصل معنا عبر واتساب، مناطق التغطية (جميع مدن عسير)، سياسة الخصوصية، تسجيل الخروج (red). |

## Admin dashboard (desktop, 1440×900)

| # | Screen | Prompt (after the brief) |
|---|---|---|
| D1 | Admin login | Split layout: right side brand panel (teal gradient, logo, tagline "لوحة إدارة العمليات"); left side login card with email, password, "تذكرني", button "تسجيل الدخول". |
| D2 | Orders overview | RTL sidebar (الطلبات with count badge، الخدمات والأسعار، الفرق، التقارير، الإعدادات); top bar with search and admin avatar; 4 KPI cards (طلبات جديدة 3، قيد التنفيذ 5، مكتملة اليوم 12، إيرادات الشهر 48,750 ر.س); filters row (الحالة، المدينة، القسم، التاريخ); data table: رقم الطلب، العميل + جوال، الخدمة + الخيار، المدينة + الحي، الموعد، المبلغ، الفريق (dropdown)، الحالة (pill); new rows highlighted; pagination. |
| D3 | Order details | Side drawer or page: customer info, address with map, service and price, payment, assign team dropdown (filtered by category, city first), status action buttons showing only allowed next steps, cancel with reason, vertical status history with admin names and timestamps. |
| D4 | Services & pricing | Services grouped by category tabs; each service row: icon, name AR/EN, options with editable prices (or "بعد المعاينة"), order count, visibility toggle, edit button; "إضافة خدمة" primary button. |
| D5 | Teams | Grid of team cards: name, category badge, city, active/completed counts, average rating, active toggle; "إضافة فريق" button opening a form (name, category, city). |
| D6 | Reports | Date range picker; KPI row; bar chart orders by city (Asir cities); donut chart orders by category; table top services with revenue. |
