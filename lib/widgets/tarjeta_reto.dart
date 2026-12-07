import 'package:flutter/material.dart';

import '../data/retos_especiales.dart';
import '../theme.dart';
import 'control_estadisticas_retos.dart';
import 'medidas_tarjeta.dart';

class TarjetaReto extends StatelessWidget {
  const TarjetaReto({
    required this.textoReto,
    required this.fadeAnimation,
    required this.estadisticas,
    required this.turnoActual,
    this.retoEspecial,
    super.key,
  });

  final String textoReto;
  final Animation<double> fadeAnimation;
  final ControlEstadisticasRetos estadisticas;
  final int turnoActual;
  final RetoEspecial? retoEspecial;

  @override
  Widget build(BuildContext context) {
    final especial = retoEspecial;
    final texto = (especial?.descripcion ?? textoReto).trim();
    final jugador = estadisticas.jugadorEnTurno(turnoActual)?.nombre.trim();
    final turnos = especial?.turnosTotales ?? 0;
    final detalle = especial == null
        ? jugador
        : 'Regla especial · $turnos ${turnos == 1 ? 'turno' : 'turnos'}';
    final acento = especial == null ? AppColors.primary : AppColors.warning;

    return FadeTransition(
      opacity: fadeAnimation,
      child: LayoutBuilder(
        builder: (context, limites) {
          final pantalla = MediaQuery.sizeOf(context);
          final medidas = MedidasTarjeta.desde(
            maxWidth: limites.hasBoundedWidth ? limites.maxWidth : pantalla.width,
            maxHeight: limites.hasBoundedHeight ? limites.maxHeight : pantalla.height,
          );
          final margen = medidas.pantallaBaja ? 16.0 : 24.0;
          final fuente = medidas.tamanoTexto(texto.length).clamp(18, 32).toDouble();

          return Center(
            child: SizedBox(
              width: medidas.ancho,
              height: medidas.alto,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(AppSizes.radiusExtraLarge),
                  border: Border.all(color: Color.alphaBlend(
                    acento.withValues(alpha: 0.14), AppColors.border,
                  )),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.shadow.withValues(alpha: 0.10),
                      blurRadius: 18,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: LayoutBuilder(
                  builder: (context, tarjeta) {
                    return SingleChildScrollView(
                      primary: false,
                      padding: EdgeInsets.symmetric(
                        horizontal: medidas.padding,
                        vertical: margen,
                      ),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          minHeight: (tarjeta.maxHeight - 2 * margen)
                              .clamp(0.0, double.infinity).toDouble(),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            if (detalle != null && detalle.isNotEmpty) ...[
                              Text(
                                detalle,
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  color: AppColors.textSecondary,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 10),
                            ],
                            Container(
                              width: 32,
                              height: 3,
                              decoration: BoxDecoration(
                                color: acento,
                                borderRadius: BorderRadius.circular(2),
                              ),
                            ),
                            SizedBox(height: medidas.pantallaBaja ? 12 : 20),
                            Text(
                              texto.isEmpty ? 'Preparando el reto…' : texto,
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: AppColors.textPrimary,
                                fontSize: fuente,
                                fontWeight: FontWeight.w700,
                                height: 1.32,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
