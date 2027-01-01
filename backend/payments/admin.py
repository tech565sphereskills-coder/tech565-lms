from django.contrib import admin
from .models import CertificatePayment, PaymentReceipt, PaymentSettings


@admin.register(PaymentSettings)
class PaymentSettingsAdmin(admin.ModelAdmin):
    list_display = ("certificate_fee", "bank_name", "account_number", "account_name", "updated_at")
    readonly_fields = ("bank_name", "account_number", "account_name")


@admin.register(CertificatePayment)
class CertificatePaymentAdmin(admin.ModelAdmin):
    list_display = ("certificate", "student", "amount", "status", "verified_by", "verified_at")
    list_filter = ("status",)
    search_fields = ("certificate__certificate_id", "student__email", "transaction_reference")


@admin.register(PaymentReceipt)
class PaymentReceiptAdmin(admin.ModelAdmin):
    list_display = ("payment", "original_filename", "uploaded_at")
