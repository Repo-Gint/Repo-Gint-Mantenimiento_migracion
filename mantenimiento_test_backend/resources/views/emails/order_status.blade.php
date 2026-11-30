<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Estado de Orden Actualizado</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
    @include('emails.styles')
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; -webkit-font-smoothing: antialiased; color: #1e293b;">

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
                            <table width="100%" border="0" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td valign="middle">
                                        <p class="header-eyebrow" style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #93c5fd;">
                                            NOTIFICACI&Oacute;N OFICIAL DE PLANTA
                                        </p>
                                        <h1 class="header-title" style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.3px;">
                                            Estado de Orden Actualizado
                                        </h1>
                                    </td>
                                    <td align="right" valign="middle">
                                        <table border="0" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td bgcolor="{{ $data['status_color'] ?? '#6c757d' }}" style="background-color: {{ $data['status_color'] ?? '#6c757d' }}; border-radius: 20px; padding: 6px 14px;">
                                                    <span style="font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: #ffffff;">
                                                        {!! $data['status_icon'] ?? '&#9881;' !!} {{ $data['status'] }}
                                                    </span>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- INTRODUCCIÓN -->
                    <tr>
                        <td class="intro-pad" style="padding: 32px 32px 24px 32px;">
                            <p class="greeting" style="margin: 0 0 10px 0; font-size: 17px; font-weight: 700; color: #0f172a;">
                                Estimado(a) {{ $data['employee_name'] ?? 'Usuario' }},
                            </p>
                            <p class="body-text" style="margin: 0; font-size: 15px; line-height: 1.65; color: #475569;">
                                Le informamos que la orden <span style="color: #2563eb; font-weight: 700;">{{ $data['folio'] }}</span> ha cambiado de estatus a <span style="color: #0f172a; font-weight: 700;">{{ $data['status'] }}</span>
                                @if(!empty($data['es_general']))
                                    en la categor&iacute;a de <span style="color: #0f172a; font-weight: 700;">Mantenimiento General</span>.
                                @else
                                    para la m&aacute;quina <span style="color: #0f172a; font-weight: 700;">{{ $data['machine'] ?? 'Asignada' }}</span>.
                                @endif
                            </p>
                        </td>
                    </tr>

                    <!-- FECHA ESTIMADA DE ENTREGA (SOLO MANTENIMIENTO PREVENTIVO) -->
                    @if(!empty($data['delivery_date']))
                    <tr>
                        <td class="section-pad" style="padding: 0 32px 24px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#fefce8" class="card-preventive" style="width: 100%; background-color: #fefce8; border: 1px solid #fde047; border-left: 4px solid #eab308; border-radius: 10px; padding: 18px 20px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #a16207;">
                                            &#128197; Programaci&oacute;n de Mantenimiento Preventivo
                                        </p>
                                        <p style="margin: 0; font-size: 14px; color: #1e293b; line-height: 1.6;">
                                            Tu orden estar&aacute; lista para la fecha:
                                            <span style="display: inline-block; background-color: #fef08a; color: #854d0e; font-weight: 800; padding: 2px 10px; border-radius: 6px; margin-left: 4px;">
                                                {{ $data['delivery_date'] }}
                                            </span>
                                            @if(!empty($data['technicians']) && is_array($data['technicians']))
                                                con el personal asignado detallado a continuaci&oacute;n.
                                            @else
                                                de acuerdo con el calendario preventivo asignado.
                                            @endif
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    @endif

                    <!-- BLOQUE DE TÉCNICOS ASIGNADOS -->
                    @if(!empty($data['technicians']) && is_array($data['technicians']))
                    <tr>
                        <td class="section-pad" style="padding: 0 32px 24px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#eff6ff" class="card-blue" style="width: 100%; background-color: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid {{ $data['status_color'] ?? '#0d6efd' }}; border-radius: 10px; padding: 18px 20px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #1d4ed8;">
                                            &#128736; Personal T&eacute;cnico Asignado a tu Orden
                                        </p>
                                        <p style="margin: 0 0 12px 0; font-size: 13.5px; color: #334155; line-height: 1.5;">
                                            Tu solicitud ya se encuentra en atenci&oacute;n por los siguientes t&eacute;cnicos de mantenimiento:
                                        </p>
                                        <table width="100%" border="0" cellpadding="0" cellspacing="0">
                                            @foreach($data['technicians'] as $tecnico)
                                            <tr>
                                                <td style="padding: 6px 12px; background-color: #ffffff; border: 1px solid #dbeafe; border-radius: 6px; font-size: 13.5px; font-weight: 700; color: #0f172a;">
                                                    <span style="color: {{ $data['status_color'] ?? '#0d6efd' }}; margin-right: 6px;">&#9679;</span> {{ $tecnico }}
                                                </td>
                                            </tr>
                                            <tr><td style="height: 6px;"></td></tr>
                                            @endforeach
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    @endif

                    <!-- DETALLES TÉCNICOS Y VALIDACIÓN (SOLO SI HAY SOLUCIÓN) -->
                    @if(!empty($data['solution']))
                        @php $s = (object) $data['solution']; @endphp
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#f8fafc" class="card-gray" style="width: 100%; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px;">
                                <tr>
                                    <td>
                                        <table width="100%" border="0" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Activo / Servicio Intervenido
                                                    </p>
                                                    <p style="margin: 0; font-size: 14.5px; font-weight: 700; color: #0f172a;">
                                                        {{ $data['machine'] ?? 'Asignada' }}
                                                    </p>
                                                </td>
                                                <td width="4%"></td>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Costo Total Liquidado
                                                        <span style="background-color: #dcfce7; color: #166534; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 700; margin-left: 4px;">APROBADO</span>
                                                    </p>
                                                    <p style="margin: 0; font-size: 17px; font-weight: 800; color: #0f172a;">
                                                        {{ $s->coin ?? 'MXN' }} ${{ number_format((float)($s->order_cost ?? 0), 2) }}
                                                        <span style="font-size: 11px; font-weight: 400; color: #94a3b8;">IVA incl.</span>
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>

                                        <div style="height: 14px;"></div>

                                        <table width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; border-radius: 8px; padding: 14px 16px;">
                                            <tr>
                                                <td>
                                                    <p style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #2563eb;">
                                                        &#10003; Resoluci&oacute;n T&eacute;cnica Aplicada
                                                    </p>
                                                    <div style="margin: 0; font-size: 13.5px; line-height: 1.6; color: #1e293b;">"{!! nl2br(e($s->resolution ?? 'Sin resolución')) !!}"</div>
                                                </td>
                                            </tr>
                                        </table>

                                        <div style="height: 14px;"></div>

                                        <table width="100%" border="0" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Refacciones Utilizadas
                                                    </p>
                                                    <div style="margin: 0; font-size: 13.5px; line-height: 1.6; color: #1e293b;">"{!! nl2br(e($s->spare_parts ?? 'N/A')) !!}"</div>
                                                </td>
                                                <td width="4%"></td>
                                                <td width="48%" bgcolor="#ffffff" class="card-white" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; vertical-align: top;">
                                                    <p class="label-xs" style="margin: 0 0 5px 0; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; color: #64748b;">
                                                        Materiales e Insumos
                                                    </p>
                                                    <div style="margin: 0; font-size: 13.5px; line-height: 1.6; color: #1e293b;">"{!! nl2br(e($s->materials ?? 'N/A')) !!}"</div>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- DIAGNÓSTICO -->
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#f0fdf4" style="width: 100%; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px 18px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0; font-size: 13px; color: #166534; font-weight: 700;">&#10003; Ciclo de Diagn&oacute;stico Concluido</p>
                                        <p style="margin: 4px 0 0 0; font-size: 12px; color: #15803d;">
                                            Pruebas de rotaci&oacute;n, presi&oacute;n y parada de emergencia superadas (100%).
                                            <span style="float: right; font-weight: 800; color: #14532d; letter-spacing: 1px;">ESTABLE</span>
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- BOTONES ACEPTAR / RECHAZAR -->
                    @if(!empty($data['url_aceptar']) && !empty($data['url_rechazar']))
                    <tr>
                        <td style="padding: 0 32px 20px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" style="width: 100%; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 28px 20px; text-align: center;">
                                <tr>
                                    <td align="center">
                                        <h2 style="margin: 0 0 8px 0; font-size: 18px; color: #0f172a; font-weight: 800;">
                                            &iquest;Est&aacute; conforme con la soluci&oacute;n brindada?
                                        </h2>
                                        <p style="margin: 0 0 22px 0; font-size: 13.5px; color: #64748b; line-height: 1.5;">
                                            Al validar la soluci&oacute;n, el activo se liberar&aacute; formalmente en el sistema de planta.
                                        </p>

                                        <table border="0" cellpadding="0" cellspacing="0" align="center">
                                            <tr>
                                                <td style="padding: 0 6px;">
                                                    <table border="0" cellpadding="0" cellspacing="0">
                                                        <tr>
                                                            <td align="center" bgcolor="#16a34a" style="background-color: #16a34a; border-radius: 8px;">
                                                                <a href="{{ $data['url_aceptar'] }}" target="_blank" style="display: inline-block; padding: 13px 26px; font-size: 14px; font-weight: 700; color: #ffffff; text-decoration: none; border-radius: 8px;">
                                                                    &#10003; Aceptar Soluci&oacute;n
                                                                </a>
                                                            </td>
                                                        </tr>
                                                    </table>
                                                </td>
                                                <td style="padding: 0 6px;">
                                                    <table border="0" cellpadding="0" cellspacing="0">
                                                        <tr>
                                                            <td align="center" bgcolor="#fef2f2" style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;">
                                                                <a href="{{ $data['url_rechazar'] }}" target="_blank" style="display: inline-block; padding: 13px 26px; font-size: 14px; font-weight: 700; color: #dc2626; text-decoration: none; border-radius: 8px;">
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
                            </table>
                        </td>
                    </tr>
                    @endif
                    @endif

                    <!-- FOOTER SISTEMA -->
                    <tr>
                        <td style="padding: 0 32px 30px 32px;">
                            <table border="0" cellpadding="0" cellspacing="0" bgcolor="#f8fafc" style="width: 100%; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px;">
                                <tr>
                                    <td align="left" style="font-size: 13px; color: #475569;">
                                        Puede revisar el historial completo en el sistema.
                                    </td>
                                    <td align="right">
                                        <a href="{{ $data['url'] ?? 'http://localhost:4200/login' }}" target="_blank" style="display: inline-block; padding: 9px 16px; background-color: #2563eb; color: #ffffff; border-radius: 6px; font-size: 12.5px; font-weight: 700; text-decoration: none;">
                                            Ver Orden en el Sistema &rarr;
                                        </a>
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
                            <strong style="color: #475569;">Mantenimiento T&eacute;cnico</strong>
                        </td>
                    </tr>
                </table>

            </td>
        </tr>
    </table>
</body>
</html>