import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from './core/auth/auth.service';
import { DiaryService } from './core/diary/diary.service';
import { Assignment, Grade, Lesson, Profile } from './core/supabase/database.types';
import { AdminPageComponent } from './admin/admin-page.component';

type Section = 'Главная' | 'Расписание' | 'Задания' | 'Успеваемость' | 'Администрирование';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminPageComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly diary = inject(DiaryService);

  readonly sections = computed<Section[]>(() => this.profile()?.role === 'admin'
    ? ['Главная', 'Расписание', 'Задания', 'Успеваемость', 'Администрирование']
    : ['Главная', 'Расписание', 'Задания', 'Успеваемость']);
  readonly colors = ['#6c63ff', '#ff8b67', '#41b99a', '#e8b648', '#ec6f92'];
  readonly activeSection = signal<Section>('Главная');
  readonly profile = signal<Profile | null>(null);
  readonly lessons = signal<Lesson[]>([]);
  readonly assignments = signal<Assignment[]>([]);
  readonly grades = signal<Grade[]>([]);
  readonly selectedDay = signal(this.dateKey(new Date()));
  readonly dataLoading = signal(false);
  readonly errorMessage = signal('');
  readonly authMessage = signal('');
  readonly registerMode = signal(false);

  email = '';
  password = '';
  fullName = '';
  authBusy = false;

  readonly weekDays = computed(() => {
    const today = new Date();
    const monday = new Date(today);
    const offset = (today.getDay() + 6) % 7;
    monday.setDate(today.getDate() - offset);
    monday.setHours(0, 0, 0, 0);
    return Array.from({ length: 5 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return {
        key: this.dateKey(date),
        short: new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date).replace('.', ''),
        date: date.getDate(),
      };
    });
  });

  readonly selectedLessons = computed(() => this.lessons().filter(item => this.dateKey(new Date(item.starts_at)) === this.selectedDay()));
  readonly todayLessons = computed(() => this.lessons().filter(item => this.dateKey(new Date(item.starts_at)) === this.dateKey(new Date())));
  readonly pendingAssignments = computed(() => this.assignments().filter(item => !item.completed));
  readonly completedCount = computed(() => this.assignments().filter(item => item.completed).length);
  readonly averageGrade = computed(() => {
    const values = this.grades().map(item => Number(item.value));
    return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : '—';
  });
  readonly gradeSummary = computed(() => {
    const groups = new Map<string, number[]>();
    for (const grade of this.grades()) groups.set(grade.subject, [...(groups.get(grade.subject) ?? []), Number(grade.value)]);
    return [...groups.entries()].map(([subject, values], index) => ({
      subject,
      value: values.reduce((sum, value) => sum + value, 0) / values.length,
      color: this.colors[index % this.colors.length],
    }));
  });

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) void this.loadData();
      else this.clearData();
    });
  }

  async submitAuth(): Promise<void> {
    this.errorMessage.set('');
    this.authMessage.set('');
    this.authBusy = true;
    try {
      if (this.registerMode()) {
        await this.auth.signUp(this.email.trim(), this.password, this.fullName.trim());
        this.authMessage.set('Регистрация выполнена. Если включено подтверждение email, проверьте почту.');
      } else {
        await this.auth.signIn(this.email.trim(), this.password);
      }
    } catch (error) {
      this.errorMessage.set(this.errorText(error));
    } finally {
      this.authBusy = false;
    }
  }

  async signOut(): Promise<void> {
    try { await this.auth.signOut(); } catch (error) { this.errorMessage.set(this.errorText(error)); }
  }

  
async loadData(): Promise<void> {
  if (this.dataLoading()) return;

  this.dataLoading.set(true);
  this.errorMessage.set('');

  const days = this.weekDays();

  try {
    const [profile, assignments, grades] = await Promise.all([
      this.diary.getProfile(),
      this.diary.getAssignments(),
      this.diary.getGrades(),
    ]);

    this.profile.set(profile);
    this.assignments.set(assignments);
    this.grades.set(grades);

    const mondaySchedule = [
      { subject: 'ОВП', room: '21' },
      { subject: 'Биология', room: '22' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'Англ. язык', room: '23' },
      { subject: 'Физкультура', room: null },
      { subject: 'География', room: '25' },
      { subject: 'Математика', room: '20' },
    ];

    const tuesdaySchedule = [
      { subject: 'ИЗО', room: '11' },
      { subject: 'История', room: '17' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'Литература', room: '29' },
      { subject: 'Математика', room: '20' },
      { subject: '—', room: null },
      { subject: 'Русский язык (угл.)', room: '18' },
    ];

    const wednesdaySchedule = [
      { subject: 'Литература', room: '29' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'Труд', room: '1/11' },
      { subject: 'Труд', room: '1/11' },
      { subject: 'Англ. язык', room: '23' },
      { subject: 'Математика', room: '20' },
    ];

    const thursdaySchedule = [
      { subject: '—', room: null },
      { subject: 'История', room: '17' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'Музыка', room: '21' },
      { subject: 'Математика', room: '20' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'РМГ', room: '11' },
      { subject: 'Русский язык (угл.)', room: '18' },
    ];

    const fridaySchedule = [
      { subject: '—', room: null },
      { subject: 'Физкультура', room: null },
      { subject: 'Литература', room: '29' },
      { subject: 'Русский язык', room: '18/16/29' },
      { subject: 'История', room: '17' },
      { subject: 'Математика', room: '20' },
      { subject: 'Кл. час', room: '11' },
    ];

    const mondayTimes = [
      ['09:20', '10:00'],
      ['10:15', '10:55'],
      ['11:10', '11:50'],
      ['12:05', '12:45'],
      ['13:00', '13:40'],
      ['13:55', '14:35'],
      ['14:45', '15:25'],
    ];

    const weekdayTimes = [
      ['08:45', '09:25'],
      ['09:40', '10:20'],
      ['10:35', '11:15'],
      ['11:30', '12:10'],
      ['12:25', '13:05'],
      ['13:20', '14:00'],
      ['14:10', '14:50'],
      ['15:00', '15:40'],
    ];

    const schedules: Record<number, typeof mondaySchedule> = {
      1: mondaySchedule,
      2: tuesdaySchedule,
      3: wednesdaySchedule,
      4: thursdaySchedule,
      5: fridaySchedule,
    };

    const localLessons: Lesson[] = [];

    for (const day of days) {
      const date = new Date(`${day.key}T12:00:00`);
      const weekday = date.getDay();

      const schedule = schedules[weekday];
      if (!schedule) continue;

      const times = weekday === 1 ? mondayTimes : weekdayTimes;

      schedule.forEach((lesson, index) => {
        const time = times[index];

        localLessons.push({
          id: `${day.key}-${index + 1}`,
          user_id: profile?.id ?? '',
          subject: lesson.subject,
          teacher: null,
          room: lesson.room,
          starts_at: new Date(
            `${day.key}T${time[0]}:00`
          ).toISOString(),
          ends_at: new Date(
            `${day.key}T${time[1]}:00`
          ).toISOString(),
          color: null,
          created_at: new Date().toISOString(),
        });
      });
    }

    this.lessons.set(localLessons);

  } catch (error) {
    this.errorMessage.set(this.errorText(error));
  } finally {
    this.dataLoading.set(false);
  }
}


  async toggleAssignment(item: Assignment): Promise<void> {
    const previous = item.completed;
    this.assignments.update(items => items.map(current => current.id === item.id ? { ...current, completed: !previous } : current));
    try {
      const updated = await this.diary.setAssignmentCompleted(item.id, !previous);
      this.assignments.update(items => items.map(current => current.id === item.id ? updated : current));
    } catch (error) {
      this.assignments.update(items => items.map(current => current.id === item.id ? { ...current, completed: previous } : current));
      this.errorMessage.set(this.errorText(error));
    }
  }

  selectSection(section: Section): void { this.activeSection.set(section); }
  lessonTime(value: string): string { return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date(value)); }
  dueText(value: string | null): string { return value ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(value)) : 'Без срока'; }
  displayName(): string { return this.profile()?.full_name || this.auth.user()?.email?.split('@')[0] || 'Ученик'; }
  initials(): string { return this.displayName().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  private dateKey(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
  private clearData(): void { this.profile.set(null); this.lessons.set([]); this.assignments.set([]); this.grades.set([]); }
  private errorText(error: unknown): string { return error instanceof Error ? error.message : 'Не удалось выполнить запрос к базе данных'; }
}
