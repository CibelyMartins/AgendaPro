export type ScheduledAppointment = {
  scheduled_at: string;
  status: 'agendado' | 'concluido' | 'cancelado';
};

/** Regras de domínio do calendário, sem dependência do Express ou do banco. */
export default class AppointmentRules {
  static overlaps(
    requestedAt: string,
    durationMinutes: number,
    existing: ScheduledAppointment[],
  ): boolean {
    const requestedStart = new Date(requestedAt).getTime();
    const requestedEnd = requestedStart + durationMinutes * 60_000;

    return existing.some((appointment) => {
      if (appointment.status === 'cancelado') return false;
      const existingStart = new Date(appointment.scheduled_at).getTime();
      const existingEnd = existingStart + durationMinutes * 60_000;
      return requestedStart < existingEnd && existingStart < requestedEnd;
    });
  }

}
