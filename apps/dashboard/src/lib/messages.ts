/** Arabic messages for API error codes (docs/02-design/api-design.md §5). */
const messages: Record<string, string> = {
  AUTH_INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  AUTH_ACCOUNT_LOCKED: "تم إيقاف الدخول مؤقتاً بعد محاولات خاطئة متكررة. حاول بعد 15 دقيقة.",
  AUTH_ACCOUNT_DISABLED: "هذا الحساب موقوف. تواصل مع مدير النظام.",
  RATE_LIMITED: "محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.",
  VALIDATION_FAILED: "تحقق من البريد الإلكتروني وكلمة المرور",
  NETWORK_ERROR: "تعذر الاتصال بالخادم. حاول مرة أخرى.",
  TEAM_NAME_TAKEN: "يوجد فريق بهذا الاسم. اختر اسماً آخر.",
  TEAM_HAS_ACTIVE_ORDERS: "لا يمكن تغيير قسم فريق لديه طلبات جارية. أنهِ طلباته أو انقلها أولاً.",
  CITY_UNAVAILABLE: "هذه المدينة غير مخدومة حالياً.",
  ORDER_VERSION_CONFLICT: "غيّر شخص آخر هذا الطلب للتو. حدّث الصفحة لترى آخر حالة ثم حاول مرة أخرى.",
  ORDER_INVALID_TRANSITION: "لم يعد هذا الإجراء ممكناً لهذا الطلب. حدّث الصفحة لترى حالته الحالية.",
  TEAM_UNAVAILABLE: "هذا الفريق موقوف أو غير موجود. اختر فريقاً آخر.",
  TEAM_CATEGORY_MISMATCH: "هذا الفريق لا يقدّم هذه الخدمة. اختر فريقاً من نفس القسم.",
  ORDER_PRICE_REQUIRED: "حدّد السعر النهائي أولاً، فهذا الطلب سعره بعد المعاينة.",
  ORDER_CLOSED: "هذا الطلب مكتمل أو ملغي، ولا يمكن تعديله.",
  SERVICE_SLUG_TAKEN: "هذا المعرّف مستخدم لخدمة أخرى (حتى المحذوفة). اختر معرّفاً آخر.",
  SERVICE_NEEDS_OPTION: "لا يمكن حذف آخر خيار. أضف خياراً آخر أولاً، أو أخفِ الخدمة.",
  SERVICE_HAS_ACTIVE_ORDERS: "لا يمكن تغيير القسم وعلى الخدمة طلبات جارية. أنهِ الطلبات أولاً.",
  NOT_FOUND: "العنصر غير موجود، ربما حُذف أو الرابط غير صحيح.",
};

export function errorMessage(code: string): string {
  return messages[code] ?? "حدث خطأ غير متوقع. حاول مرة أخرى.";
}
