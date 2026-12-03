/// The logged-in user, as returned by `GET /me` (OpenAPI `User`).
class AppUser {
  const AppUser({
    required this.id,
    required this.role,
    required this.preferredLocale,
    this.phone,
    this.email,
    this.fullName,
  });

  final String id;
  final String role;
  final String? phone;
  final String? email;
  final String? fullName;
  final String preferredLocale;

  /// US-02: a customer must enter their name after the first login.
  bool get needsProfile => fullName == null || fullName!.trim().isEmpty;

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
    id: json['id'] as String,
    role: json['role'] as String,
    phone: json['phone'] as String?,
    email: json['email'] as String?,
    fullName: json['fullName'] as String?,
    preferredLocale: json['preferredLocale'] as String? ?? 'ar',
  );

  AppUser copyWith({String? fullName, String? preferredLocale}) => AppUser(
    id: id,
    role: role,
    phone: phone,
    email: email,
    fullName: fullName ?? this.fullName,
    preferredLocale: preferredLocale ?? this.preferredLocale,
  );
}
