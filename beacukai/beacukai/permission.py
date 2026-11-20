import frappe

def has_app_permission():
    # Mengambil user yang sedang aktif
    user = frappe.session.user
    
    # Administrator otomatis diizinkan melihat ikon desk
    if user == "Administrator":
        return True
        
    # Ambil daftar role dari user yang sedang login
    user_roles = frappe.get_roles(user)
    
    # Izinkan jika user memiliki salah satu dari role di bawah ini
    allowed_roles = ["System Manager"]
    
    return any(role in user_roles for role in allowed_roles)
