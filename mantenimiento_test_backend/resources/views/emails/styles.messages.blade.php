<style>
    body, table, td, p, a, div {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    .email-wrapper {
        width: 100%;
        background-color: #f1f5f9;
        padding: 36px 12px;
    }
    .email-container {
        max-width: 640px;
        width: 100%;
        margin: 0 auto;
        background-color: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        border-collapse: separate;
        overflow: hidden;
    }
    .email-header {
        background-color: #0f172a;
        background-image: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
        padding: 28px 32px;
        border-bottom: 4px solid #3b82f6;
    }
    .header-eyebrow {
        margin: 0 0 6px 0;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 1.5px;
        text-transform: uppercase;
        color: #93c5fd;
    }
    .header-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: #ffffff;
        letter-spacing: -0.3px;
    }
    .section-pad {
        padding: 0 32px 20px 32px;
    }
    .greeting {
        margin: 0 0 8px 0;
        font-size: 17px;
        font-weight: 700;
        color: #0f172a;
    }
    .body-text {
        margin: 0;
        font-size: 15px;
        line-height: 1.65;
        color: #475569;
    }
    .card-preventive {
        width: 100%;
        background-color: #fefce8;
        border: 1px solid #fde047;
        border-left: 4px solid #eab308;
        border-radius: 10px;
        padding: 16px 18px;
    }
    .card-gray {
        width: 100%;
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 18px;
    }
    .card-white {
        background-color: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 14px 16px;
        vertical-align: top;
    }
    .card-message {
        background-color: #eff6ff;
        border-left: 4px solid #2563eb;
        border-radius: 6px;
        padding: 16px 18px;
    }
    .card-action {
        width: 100%;
        background-color: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 26px 20px;
        text-align: center;
    }
    .label-xs {
        margin: 0 0 5px 0;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.7px;
        color: #64748b;
    }
    .btn-primary {
        display: inline-block;
        padding: 13px 26px;
        font-size: 14px;
        font-weight: 700;
        color: #ffffff;
        text-decoration: none;
        border-radius: 8px;
        background-color: #2563eb;
    }
    .btn-accept {
        display: inline-block;
        padding: 11px 20px;
        font-size: 13.5px;
        font-weight: 700;
        color: #ffffff;
        text-decoration: none;
        border-radius: 8px;
        background-color: #16a34a;
    }
    .btn-reject {
        display: inline-block;
        padding: 10px 18px;
        font-size: 13.5px;
        font-weight: 700;
        color: #dc2626;
        text-decoration: none;
        border-radius: 8px;
        background-color: #ffffff;
        border: 1px solid #dc2626;
    }
    .footer-legal {
        max-width: 640px;
        width: 100%;
        margin: 20px auto 0 auto;
        text-align: center;
        padding: 0 16px;
        font-size: 11px;
        color: #64748b;
        line-height: 1.6;
    }
    @media only screen and (max-width: 600px) {
        .email-header, .section-pad {
            padding-left: 20px !important;
            padding-right: 20px !important;
        }
        .stack-col {
            display: block !important;
            width: 100% !important;
            margin-bottom: 10px !important;
        }
    }
</style>