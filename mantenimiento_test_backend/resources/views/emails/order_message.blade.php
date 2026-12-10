<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notificaci&oacute;n de Seguimiento de Orden</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
    @include('emails.styles')
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #1e293b;">
    <table width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#f1f5f9" class="email-wrapper" style="width: 100%; background-color: #f1f5f9; padding: 36px 12px;">
        <tr>
            <td align="center">

                <!--[if mso]>
                <table width="640" border="0" cellpadding="0" cellspacing="0" align="center"><tr><td>
                <![endif]-->

                <table border="0" cellpadding="0" cellspacing="0" bgcolor="#ffffff" class="email-container" style="max-width: 640px; width: 100%; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; border-collapse: separate; overflow: hidden;">

                    <!-- ENCABEZADO -->
                    <tr>
                        <td bgcolor="#0f172a" class="email-header" style="background-color: #0f172a; background-image: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%); padding: 28px 32px; border-bottom: 4px solid #3b82f6;">
                            <p class="header-eyebrow" style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #93c5fd;">
                                Bit&aacute;cora de Mantenimiento
                            </p>
                            <h2 class="header-title" style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.3px;">
                                Seguimiento de Orden #{{ $detalles['folio'] }}
                            </h2>
                        </td>
                    </tr>

                    <!-- INTRODUCCIÓN -->
                    <tr>
                        <td style="padding: 32px 32px 20px 32px;">
                            <p class="greeting" style="margin: 0 0 8px 0; font-size: 17px; font-weight: 700; color: #0f172a;">Hola,</p>
                            <p class="body-text" style="margin: 0; font-size: 15px; line-height: 1.65; color: #475569;">
                                Tienes una nueva notificaci&oacute;n respecto a la orden
                                <span style="color: #2563eb; font-weight: 700;">#{{ $detalles['folio'] }}</span>.
                            </p>
                        </td>
                    </tr>

                    <!-- FECHA ESTIMADA DE ENTREGA (SI ES PREVENTIVA) -->
                    @if(!empty($detalles['delivery_date']))
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#fefce8" class="card-preventive" style="width: 100%; background-color: #fefce8; border: 1px solid #fde047; border-left: 4px solid #eab308; border-radius: 10px; padding: 16px 18px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 4px 0; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #a16207;">
                                            &#128197; Fecha Estimada de Entrega (Preventivo)
                                        </p>
                                        <p style="margin: 0; font-size: 14px; color: #1e293b; line-height: 1.5;">
                                            Tu orden estar&aacute; lista para la fecha:
                                            <strong style="color: #854d0e;">{{ $detalles['delivery_date'] }}</strong>.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    @endif

                    <!-- BLOQUE DE METADATOS Y MENSAJE -->
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#f8fafc" class="card-gray" style="width: 100%; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
                                <tr>
                                    <td>
                                        <table width="100%" border="0" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Remitente
                                                    </p>
                                                    <p style="margin: 0; font-size: 14.5px; font-weight: 700; color: #0f172a;">
                                                        {{ $detalles['remitente'] }}
                                                    </p>
                                                </td>
                                                <td width="4%"></td>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Fecha y Hora
                                                    </p>
                                                    <p style="margin: 0; font-size: 14.5px; font-weight: 700; color: #0f172a;">
                                                        Hoy, {{ date('h:i A') }}
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>

                                        <div style="height: 14px;"></div>

                                        <table width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#eff6ff" style="background-color: #eff6ff; border-left: 4px solid #2563eb; border-radius: 6px; padding: 16px 18px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #1d4ed8;">
                                                        Mensaje Registrado
                                                    </p>
                                                    <div style="margin: 0; font-size: 13.5px; line-height: 1.6; color: #1e293b;">"{!! $detalles['content'] !!}"</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- EVALUACIÓN DE SOLUCIÓN (SOLO EN RECORDATORIOS PENDIENTES) -->
                    @if(!empty($detalles['url_aceptar']) && !empty($detalles['url_rechazar']))
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="width: 100%; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px 20px; text-align: center;">
                                <tr>
                                    <td align="center">
                                        <p style="margin: 0 0 6px 0; font-size: 17px; font-weight: 800; color: #0f172a;">
                                            &iquest;Est&aacute; conforme con la soluci&oacute;n brindada?
                                        </p>
                                        <p style="margin: 0 0 18px 0; font-size: 13px; color: #64748b;">
                                            Al validar la soluci&oacute;n, el activo se liberar&aacute; formalmente en el sistema de planta.
                                        </p>
                                        <table border="0" cellpadding="0" cellspacing="0" align="center">
                                            <tr>
                                                <td align="center" bgcolor="#16a34a" style="background-color: #16a34a; border-radius: 8px;">
                                                    <a href="{{ $detalles['url_aceptar'] }}" target="_blank" style="display: inline-block; padding: 11px 20px; font-size: 13.5px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 8px;">
                                                        &#10003; Aceptar Soluci&oacute;n
                                                    </a>
                                                </td>
                                                <td width="12"></td>
                                                <td align="center" bgcolor="#ffffff" style="background-color: #ffffff; border: 1px solid #dc2626; border-radius: 8px;">
                                                    <a href="{{ $detalles['url_rechazar'] }}" target="_blank" style="display: inline-block; padding: 10px 18px; font-size: 13.5px; font-weight: 700; color: #dc2626; text-decoration: none; border-radius: 8px;">
                                                        &#10005; Rechazar / Reportar
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    @endif

                    <!-- BOTÓN DE ACCIÓN -->
                    <tr>
                        <td style="padding: 4px 32px 32px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 28px 20px; text-align: center;">
                                <tr>
                                    <td align="center">
                                        <p style="margin: 0 0 6px 0; font-size: 17px; font-weight: 800; color: #0f172a;">
                                            &iquest;Deseas dar seguimiento?
                                        </p>
                                        <p style="margin: 0 0 20px 0; font-size: 13.5px; color: #64748b;">
                                            Accede a la plataforma para revisar los detalles completos de la orden.
                                        </p>
                                        <table border="0" cellpadding="0" cellspacing="0" align="center">
                                            <tr>
                                                <td align="center" bgcolor="#2563eb" style="background-color: #2563eb; border-radius: 8px;">
                                                    <a href="{{ $detalles['url'] }}" target="_blank" class="btn-primary" style="display: inline-block; padding: 13px 26px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 8px;">
                                                        Entrar a la Plataforma &rarr;
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                </table>

                <!--[if mso]>
                </td></tr></table>
                <![endif]-->

                <!-- FOOTER LEGAL -->
                <table border="0" cellpadding="0" cellspacing="0" class="footer-legal" style="max-width: 640px; width: 100%; margin: 20px auto 0 auto; text-align: center; padding: 0 16px; font-size: 11px; color: #64748b; line-height: 1.6;">
                    <tr>
                        <td>
                            Este correo fue generado autom&aacute;ticamente por el sistema de gesti&oacute;n de mantenimiento. Por favor, no respondas directamente a este mensaje.
                        </td>
                    </tr>
                </table>

            </td>
        </tr>
    </table>
</body>
</html>