
class RetoEspecial {
  const RetoEspecial({
    required this.id,
    required this.descripcion,
    required this.turnosRestantes,
    required this.turnosTotales,
    required this.creado,
  })  : assert(turnosTotales > 0),
        assert(turnosRestantes >= 0),
        assert(turnosRestantes <= turnosTotales);

  factory RetoEspecial.fromJson(Map<String, dynamic> json) {
    return RetoEspecial(
      id: json['id'] as String,
      descripcion: json['descripcion'] as String,
      turnosRestantes: json['turnosRestantes'] as int,
      turnosTotales: json['turnosTotales'] as int,
      creado: DateTime.parse(json['creado'] as String),
    );
  }

  final String id;
  final String descripcion;
  final int turnosRestantes;
  final int turnosTotales;
  final DateTime creado;

  bool get activo => turnosRestantes > 0;

  bool get completado => turnosRestantes == 0;

  double get progreso {
    if (turnosTotales <= 0) return 0;
    return (turnosTotales - turnosRestantes) / turnosTotales;
  }

  double get progresoRestante {
    if (turnosTotales <= 0) return 0;
    return turnosRestantes / turnosTotales;
  }

  RetoEspecial copyWith({
    String? id,
    String? descripcion,
    int? turnosRestantes,
    int? turnosTotales,
    DateTime? creado,
  }) {
    return RetoEspecial(
      id: id ?? this.id,
      descripcion: descripcion ?? this.descripcion,
      turnosRestantes: turnosRestantes ?? this.turnosRestantes,
      turnosTotales: turnosTotales ?? this.turnosTotales,
      creado: creado ?? this.creado,
    );
  }

  RetoEspecial reducirTurno() {
    if (!activo) return this;

    return copyWith(
      turnosRestantes: turnosRestantes - 1,
    );
  }

  RetoEspecial reiniciar() {
    return copyWith(
      turnosRestantes: turnosTotales,
      creado: DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'descripcion': descripcion,
      'turnosRestantes': turnosRestantes,
      'turnosTotales': turnosTotales,
      'creado': creado.toIso8601String(),
    };
  }
}

RetoEspecial crearReto({
  required String id,
  required String descripcion,
  required int turnos,
}) {
  return RetoEspecial(
    id: id,
    descripcion: descripcion,
    turnosRestantes: turnos,
    turnosTotales: turnos,
    creado: DateTime.now(),
  );
}
