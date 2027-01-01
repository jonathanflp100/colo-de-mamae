import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AuthUser,
  DataService,
  Family,
  LocaleType,
  Profile,
  Turma,
  Post,
  Comment,
  PostTopic,
  NightMessage,
  DmThread,
  DmMessage,
  AppNotification,
  ReportTargetType,
  Feeding,
  Diaper,
  Sleep,
  Contraction,
  Appointment,
  ChecklistItem,
  ChecklistList,
  BirthPlan,
  Milestone,
  Letter,
  ScheduledQuestion,
  RiskAlert,
  AdminReportItem,
  AdminSummaryStats,
  TurmaAdminInfo,
} from './types';
import { getTurmaDetailsFromDate } from '../lib/dateUtils';

const ERROR_MESSAGES: Record<string, string> = {
  CONTEUDO_BLOQUEADO: 'Para proteger a comunidade, não é permitido compartilhar links, telefones, e-mails, Pix ou redes sociais.',
  LIMITE_POSTS: 'Aguarde 2 minutos para publicar de novo.',
  LIMITE_MENSAGENS: 'Contas novas podem enviar até 20 mensagens por dia.',
  BLOQUEADO: 'Não é possível conversar com esta mãe.',
  TURMA_DIFERENTE: 'Mensagens privadas só entre mães da mesma turma.',
  CONTA_NOVA: 'As duas contas precisam ter pelo menos 3 dias para trocar mensagens.',
  SEM_PERMISSAO: 'Você não tem permissão para fazer isso agora.',
  CODIGO_INVALIDO: 'Código de convite não encontrado.',
};

/** Converte erros do banco em mensagens amigáveis em português. */
function friendlyError(error: unknown, fallback: string): Error {
  const message = (error as { message?: string } | null)?.message || '';
  const code = Object.keys(ERROR_MESSAGES).find((key) => message.includes(key));
  if (code) return new Error(ERROR_MESSAGES[code]);
  if (message.includes('row-level security')) return new Error(ERROR_MESSAGES.SEM_PERMISSAO);
  return new Error(fallback);
}

class SupabaseService implements DataService {
  public readonly isDemoMode = false;
  private client: SupabaseClient;

  constructor(url: string, key: string) {
    this.client = createClient(url, key);
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const { data: { session } } = await this.client.auth.getSession();
    if (!session?.user) return null;
    return {
      id: session.user.id,
      email: session.user.email || '',
      created_at: session.user.created_at,
    };
  }

  async signInWithEmail(email: string, password: string): Promise<{ user: AuthUser | null; error: Error | null }> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      return { user: null, error: error || new Error('Login failed') };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email || '',
        created_at: data.user.created_at,
      },
      error: null,
    };
  }

  async signUpWithEmail(email: string, password: string): Promise<{ user: AuthUser | null; error: Error | null }> {
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      return { user: null, error: error || new Error('Signup failed') };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email || '',
        created_at: data.user.created_at,
      },
      error: null,
    };
  }

  async signInWithGoogle(): Promise<{ user: AuthUser | null; error: Error | null }> {
    const { error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      return { user: null, error };
    }
    return { user: null, error: null };
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async resetPassword(email: string): Promise<{ success: boolean; error: Error | null }> {
    const { error } = await this.client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { success: !error, error };
  }

  async updatePassword(newPassword: string): Promise<{ success: boolean; error: Error | null }> {
    const { error } = await this.client.auth.updateUser({ password: newPassword });
    return {
      success: !error,
      error: error ? friendlyError(error, 'Não foi possível trocar a senha. Abra o link do e-mail de novo.') : null,
    };
  }

  // --- Profiles ---
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;
    const { data: hasAccess } = await this.client.rpc('has_access');
    return { ...(data as Profile), has_access: hasAccess === true };
  }

  async createProfile(profile: Partial<Profile> & { id: string }): Promise<Profile> {
    const { has_access: _hasAccess, ...row } = profile;
    const { data, error } = await this.client
      .from('profiles')
      .upsert(row)
      .select()
      .single();

    if (error || !data) {
      throw error || new Error('Failed to create profile');
    }
    return data as Profile;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const { has_access: _hasAccess, ...changes } = updates;
    const { data, error } = await this.client
      .from('profiles')
      .update(changes)
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) {
      throw error || new Error('Failed to update profile');
    }
    return data as Profile;
  }

  async deleteAccount(userId: string): Promise<void> {
    void userId;
    const { error } = await this.client.rpc('delete_my_account');
    if (error) throw friendlyError(error, 'Não foi possível excluir a conta. Tente novamente.');
    await this.signOut();
  }

  async checkNicknameAvailable(nickname: string, excludeUserId?: string): Promise<boolean> {
    // A função do banco já ignora o próprio perfil de quem está logada.
    void excludeUserId;
    const { data, error } = await this.client.rpc('is_nickname_available', { p_nickname: nickname.trim() });
    if (error) return false;
    return data === true;
  }

  // --- Turmas ---
  async getTurma(turmaId: string): Promise<Turma | null> {
    const { data, error } = await this.client
      .from('turmas')
      .select('*')
      .eq('id', turmaId)
      .maybeSingle();

    if (error || !data) return null;
    return data as Turma;
  }

  async getOrCreateTurmaForDate(dateStr: string, locale: LocaleType): Promise<Turma> {
    const { slug, label, month } = getTurmaDetailsFromDate(dateStr, locale);

    const { data, error } = await this.client.rpc('get_or_create_turma', {
      p_slug: slug,
      p_label: label,
      p_month: month,
    });
    if (error || !data) throw friendlyError(error, 'Não foi possível encontrar sua turma.');
    return data as Turma;
  }

  async getTurmaMemberCount(turmaId: string): Promise<number> {
    const { data, error } = await this.client.rpc('turma_member_count', { p_turma: turmaId });
    if (error || typeof data !== 'number') return 0;
    return data;
  }

  // --- Families ---
  async getFamily(familyId: string): Promise<Family | null> {
    const { data, error } = await this.client
      .from('families')
      .select('*')
      .eq('id', familyId)
      .maybeSingle();

    if (error || !data) return null;
    return data as Family;
  }

  async createFamily(): Promise<Family> {
    // A família é criada automaticamente pelo banco junto com o perfil.
    const user = await this.getCurrentUser();
    const profile = user ? await this.getProfile(user.id) : null;
    const family = profile?.family_id ? await this.getFamily(profile.family_id) : null;
    if (!family) throw new Error('Família não encontrada');
    return family;
  }

  async getFamilyByInviteCode(_inviteCode: string): Promise<Family | null> {
    // Por segurança, códigos de outras famílias não podem ser consultados.
    // Use joinFamily para entrar com um código.
    return null;
  }

  async joinFamily(inviteCode: string): Promise<Family> {
    const { data, error } = await this.client.rpc('join_family', { p_code: inviteCode.trim() });
    if (error || !data) throw friendlyError(error, 'Não foi possível entrar na família.');
    return data as Family;
  }

  // --- Community Posts ---
  async getPosts(
    turmaId: string,
    _currentUserId?: string,
    topic?: PostTopic,
    page: number = 1,
    pageSize: number = 20
  ): Promise<{ posts: Post[]; hasMore: boolean }> {
    let query = this.client
      .from('posts')
      .select('*')
      .eq('turma_id', turmaId)
      .eq('hidden', false)
      .order('created_at', { ascending: false });

    if (topic) {
      query = query.eq('topic', topic);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error } = await query.range(from, to);
    if (error || !data) return { posts: [], hasMore: false };
    return { posts: data as Post[], hasMore: data.length === pageSize };
  }

  async getQuestionOfDay(turmaId: string): Promise<Post | null> {
    const { data, error } = await this.client.rpc('get_question_of_day', { p_turma: turmaId });
    if (error || !data || !(data as Post).id) return null;
    return data as Post;
  }

  async getPost(postId: string): Promise<Post | null> {
    const { data } = await this.client.from('posts').select('*').eq('id', postId).maybeSingle();
    return (data as Post) || null;
  }

  async createPost(post: {
    turma_id: string;
    author_id: string;
    author_nickname: string;
    body: string;
    topic: PostTopic;
    is_question_of_day?: boolean;
  }): Promise<Post> {
    const { data, error } = await this.client
      .from('posts')
      .insert({
        turma_id: post.turma_id,
        author_nickname: post.author_nickname,
        body: post.body,
        topic: post.topic,
      })
      .select()
      .single();

    if (error || !data) throw friendlyError(error, 'Não foi possível publicar. Tente novamente.');
    return data as Post;
  }

  // --- Comments ---
  async getComments(postId: string, currentUserId?: string): Promise<Comment[]> {
    const { data } = await this.client
      .from('comments')
      .select('*')
      .eq('post_id', postId)
      .eq('hidden', false)
      .order('helpful_count', { ascending: false });

    if (!data) return [];
    const comments = data as Comment[];
    if (currentUserId && comments.length > 0) {
      const { data: votes } = await this.client
        .from('helpful_votes')
        .select('comment_id')
        .eq('user_id', currentUserId)
        .in('comment_id', comments.map((c) => c.id));
      const voted = new Set((votes || []).map((v: { comment_id: string }) => v.comment_id));
      return comments.map((c) => ({ ...c, user_voted_helpful: voted.has(c.id) }));
    }
    return comments;
  }

  async createComment(comment: {
    post_id: string;
    author_id: string;
    author_nickname: string;
    body: string;
  }): Promise<Comment> {
    const { data, error } = await this.client
      .from('comments')
      .insert({
        post_id: comment.post_id,
        author_nickname: comment.author_nickname,
        body: comment.body,
      })
      .select()
      .single();

    if (error || !data) throw friendlyError(error, 'Não foi possível responder. Tente novamente.');
    return data as Comment;
  }

  async toggleHelpfulVote(commentId: string, _userId: string): Promise<{ helpful_count: number; user_voted: boolean }> {
    const { data, error } = await this.client.rpc('toggle_helpful', { p_comment: commentId });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) throw friendlyError(error, 'Não foi possível registrar seu voto.');
    return { helpful_count: row.helpful_count, user_voted: row.user_voted };
  }

  // --- Night Room ---
  async getNightMessages(room: LocaleType, _currentUserId?: string): Promise<NightMessage[]> {
    const { data } = await this.client
      .from('night_messages')
      .select('*')
      .eq('room', room)
      .eq('hidden', false)
      .order('created_at', { ascending: false })
      .limit(50);

    return ((data as NightMessage[]) || []).reverse();
  }

  async createNightMessage(message: {
    room: LocaleType;
    author_id: string;
    author_nickname: string;
    body: string;
  }): Promise<NightMessage> {
    const { data, error } = await this.client
      .from('night_messages')
      .insert({ room: message.room, author_nickname: message.author_nickname, body: message.body })
      .select()
      .single();

    if (error || !data) throw friendlyError(error, 'Não foi possível enviar. Tente novamente.');
    return data as NightMessage;
  }

  subscribeNightRoom(
    room: LocaleType,
    userId: string,
    onCount: (count: number) => void,
    onMessage: (message: NightMessage) => void
  ): () => void {
    const channel = this.client.channel(`night-room-${room}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        onCount(Object.keys(channel.presenceState()).length);
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'night_messages', filter: `room=eq.${room}` },
        (payload) => {
          const msg = payload.new as NightMessage;
          if (!msg.hidden) onMessage(msg);
        }
      )
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      this.client.removeChannel(channel);
    };
  }

  // --- Direct Messages (DMs) ---
  async getDmThreads(_userId: string): Promise<DmThread[]> {
    const { data } = await this.client.rpc('get_my_dm_threads');
    return (data as DmThread[]) || [];
  }

  async getOrCreateDmThread(_userAId: string, userBId: string, userBNickname?: string): Promise<DmThread> {
    const { data, error } = await this.client.rpc('get_or_create_dm_thread', { p_other: userBId });
    if (error || !data) throw friendlyError(error, 'Não foi possível abrir a conversa.');
    return { ...(data as DmThread), other_user_id: userBId, other_user_nickname: userBNickname };
  }

  async getDmMessages(threadId: string, _currentUserId: string): Promise<DmMessage[]> {
    const { data } = await this.client
      .from('dm_messages')
      .select('*')
      .eq('thread_id', threadId)
      .eq('hidden', false)
      .order('created_at', { ascending: true })
      .limit(200);

    return (data as DmMessage[]) || [];
  }

  async sendDmMessage(threadId: string, senderId: string, body: string): Promise<DmMessage> {
    const { data, error } = await this.client
      .from('dm_messages')
      .insert({ thread_id: threadId, sender_id: senderId, body })
      .select()
      .single();

    if (error || !data) throw friendlyError(error, 'Não foi possível enviar a mensagem.');
    return data as DmMessage;
  }

  async markDmThreadAsRead(threadId: string, currentUserId: string): Promise<void> {
    await this.client
      .from('dm_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('thread_id', threadId)
      .neq('sender_id', currentUserId)
      .is('read_at', null);
  }

  // --- Moderation: Blocks & Reports ---
  async blockUser(blockerId: string, blockedId: string): Promise<void> {
    await this.client.from('blocks').insert({ blocker_id: blockerId, blocked_id: blockedId });
  }

  async isUserBlocked(userAId: string, userBId: string): Promise<boolean> {
    const user = await this.getCurrentUser();
    const other = user?.id === userAId ? userBId : userAId;
    const { data } = await this.client.rpc('is_blocked_between', { p_other: other });
    return data === true;
  }

  async reportContent(report: {
    reporter_id: string;
    target_type: ReportTargetType;
    target_id: string;
    reason: string;
  }): Promise<void> {
    await this.client.from('reports').insert({ ...report, status: 'aberta' });
  }

  // --- In-app Notifications ---
  async getNotifications(userId: string): Promise<AppNotification[]> {
    const { data } = await this.client
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    return (data as AppNotification[]) || [];
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await this.client.from('notifications').update({ read: true }).eq('id', notificationId);
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await this.client.from('notifications').update({ read: true }).eq('user_id', userId);
  }

  // ==========================================
  // PART 4: Baby & Pregnancy Tools & Memories
  // ==========================================

  // --- Feedings ---
  async getFeedings(familyId: string): Promise<Feeding[]> {
    const { data } = await this.client
      .from('feedings')
      .select('*')
      .eq('family_id', familyId)
      .order('started_at', { ascending: false });

    return (data as Feeding[]) || [];
  }

  async saveFeeding(feeding: Omit<Feeding, 'id'> & { id?: string }): Promise<Feeding> {
    const { data, error } = await this.client
      .from('feedings')
      .upsert(feeding)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save feeding');
    return data as Feeding;
  }

  async deleteFeeding(id: string): Promise<void> {
    await this.client.from('feedings').delete().eq('id', id);
  }

  // --- Diapers ---
  async getDiapers(familyId: string): Promise<Diaper[]> {
    const { data } = await this.client
      .from('diapers')
      .select('*')
      .eq('family_id', familyId)
      .order('at', { ascending: false });

    return (data as Diaper[]) || [];
  }

  async saveDiaper(diaper: Omit<Diaper, 'id'> & { id?: string }): Promise<Diaper> {
    const { data, error } = await this.client
      .from('diapers')
      .upsert(diaper)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save diaper');
    return data as Diaper;
  }

  async deleteDiaper(id: string): Promise<void> {
    await this.client.from('diapers').delete().eq('id', id);
  }

  // --- Sleeps ---
  async getSleeps(familyId: string): Promise<Sleep[]> {
    const { data } = await this.client
      .from('sleeps')
      .select('*')
      .eq('family_id', familyId)
      .order('started_at', { ascending: false });

    return (data as Sleep[]) || [];
  }

  async saveSleep(sleep: Omit<Sleep, 'id'> & { id?: string }): Promise<Sleep> {
    const { data, error } = await this.client
      .from('sleeps')
      .upsert(sleep)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save sleep');
    return data as Sleep;
  }

  async deleteSleep(id: string): Promise<void> {
    await this.client.from('sleeps').delete().eq('id', id);
  }

  // --- Contractions ---
  async getContractions(userId: string): Promise<Contraction[]> {
    const { data } = await this.client
      .from('contractions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });

    return (data as Contraction[]) || [];
  }

  async saveContraction(contraction: Omit<Contraction, 'id'> & { id?: string }): Promise<Contraction> {
    const { data, error } = await this.client
      .from('contractions')
      .insert(contraction)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save contraction');
    return data as Contraction;
  }

  async clearContractions(userId: string): Promise<void> {
    await this.client.from('contractions').delete().eq('user_id', userId);
  }

  // --- Appointments ---
  async getAppointments(userId: string): Promise<Appointment[]> {
    const { data } = await this.client
      .from('appointments')
      .select('*')
      .eq('user_id', userId)
      .order('date_time', { ascending: true });

    return (data as Appointment[]) || [];
  }

  async saveAppointment(appointment: Omit<Appointment, 'id'> & { id?: string }): Promise<Appointment> {
    const { data, error } = await this.client
      .from('appointments')
      .upsert(appointment)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save appointment');
    return data as Appointment;
  }

  async toggleAppointmentDone(id: string, done: boolean): Promise<void> {
    await this.client.from('appointments').update({ done }).eq('id', id);
  }

  async deleteAppointment(id: string): Promise<void> {
    await this.client.from('appointments').delete().eq('id', id);
  }

  // --- Checklists (Mala & Enxoval) ---
  async getChecklistItems(userId: string, list: ChecklistList): Promise<ChecklistItem[]> {
    const { data } = await this.client
      .from('checklist_items')
      .select('*')
      .eq('user_id', userId)
      .eq('list', list);

    return (data as ChecklistItem[]) || [];
  }

  async saveChecklistItem(item: ChecklistItem): Promise<void> {
    const { id: _id, ...row } = item;
    await this.client
      .from('checklist_items')
      .upsert(row, { onConflict: 'user_id,list,item_key' });
  }

  // --- Birth Plan ---
  async getBirthPlan(userId: string): Promise<BirthPlan | null> {
    const { data, error } = await this.client
      .from('birth_plans')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return data as BirthPlan;
  }

  async saveBirthPlan(userId: string, data: Record<string, any>): Promise<BirthPlan> {
    const { data: saved, error } = await this.client
      .from('birth_plans')
      .upsert({ user_id: userId, data, updated_at: new Date().toISOString() })
      .select()
      .single();

    if (error || !saved) throw error || new Error('Failed to save birth plan');
    return saved as BirthPlan;
  }

  // --- Milestones ---
  async getMilestones(userId: string): Promise<Milestone[]> {
    const { data } = await this.client
      .from('milestones')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    return (data as Milestone[]) || [];
  }

  async saveMilestone(milestone: Omit<Milestone, 'id'> & { id?: string }): Promise<Milestone> {
    const { data, error } = await this.client
      .from('milestones')
      .upsert(milestone)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save milestone');
    return data as Milestone;
  }

  async deleteMilestone(id: string): Promise<void> {
    await this.client.from('milestones').delete().eq('id', id);
  }

  // --- Letters ---
  async getLetters(userId: string): Promise<Letter[]> {
    const { data } = await this.client
      .from('letters')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    return (data as Letter[]) || [];
  }

  async saveLetter(letter: Omit<Letter, 'id'> & { id?: string }): Promise<Letter> {
    const { data, error } = await this.client
      .from('letters')
      .upsert(letter)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save letter');
    return data as Letter;
  }

  async deleteLetter(id: string): Promise<void> {
    await this.client.from('letters').delete().eq('id', id);
  }

  // ==========================================
  // PART 5: ADMIN PANEL & MODERATION
  // ==========================================

  async getAdminSummaryStats(): Promise<AdminSummaryStats> {
    const { data, error } = await this.client.rpc('admin_summary_stats');
    if (error || !data) throw friendlyError(error, 'Não foi possível carregar o resumo.');
    const stats = data as AdminSummaryStats;
    return {
      ...stats,
      mostActiveTurmas: stats.mostActiveTurmas || [],
      chart30Days: stats.chart30Days || [],
    };
  }

  async getAdminReports(): Promise<AdminReportItem[]> {
    const { data } = await this.client.rpc('admin_reports');
    return (data as AdminReportItem[]) || [];
  }

  async resolveReport(reportId: string, action: 'ocultar' | 'manter' | 'advertir' | 'banir', _notes?: string): Promise<void> {
    const { error } = await this.client.rpc('admin_resolve_report', { p_report: reportId, p_action: action });
    if (error) throw friendlyError(error, 'Não foi possível resolver a denúncia.');
  }

  async getRiskAlerts(): Promise<RiskAlert[]> {
    const { data } = await this.client
      .from('risk_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    return (data as RiskAlert[]) || [];
  }

  async markRiskAlertAccompanied(alertId: string): Promise<void> {
    await this.client.from('risk_alerts').update({ status: 'acompanhado' }).eq('id', alertId);
  }

  async recordRiskAlert(alert: { text: string; matched_word: string; user_id?: string; user_nickname?: string }): Promise<void> {
    await this.client.from('risk_alerts').insert({
      user_id: alert.user_id,
      user_nickname: alert.user_nickname,
      text: alert.text,
      matched_word: alert.matched_word,
      status: 'pendente',
    });
  }

  async getScheduledQuestions(): Promise<ScheduledQuestion[]> {
    const { data } = await this.client
      .from('scheduled_questions')
      .select('*')
      .order('date', { ascending: true });

    return ((data as ScheduledQuestion[]) || []).map((q) => ({ ...q, turma_id: q.turma_id || 'all' }));
  }

  async saveScheduledQuestion(item: Omit<ScheduledQuestion, 'id'> & { id?: string }): Promise<ScheduledQuestion> {
    const { data, error } = await this.client
      .from('scheduled_questions')
      .upsert({ ...item, turma_id: !item.turma_id || item.turma_id === 'all' ? null : item.turma_id })
      .select()
      .single();

    if (error || !data) throw friendlyError(error, 'Não foi possível salvar a pergunta.');
    return { ...(data as ScheduledQuestion), turma_id: (data as ScheduledQuestion).turma_id || 'all' };
  }

  async deleteScheduledQuestion(id: string): Promise<void> {
    await this.client.from('scheduled_questions').delete().eq('id', id);
  }

  async getAdminTurmas(): Promise<TurmaAdminInfo[]> {
    const { data } = await this.client.rpc('admin_turmas');
    const rows = (data as Array<TurmaAdminInfo & { merged_into?: string | null }>) || [];
    return rows.map((t) => {
      const target = rows.find((r) => r.id === t.merged_into);
      return {
        ...t,
        is_merged: !!t.merged_into,
        merged_with_id: t.merged_into || undefined,
        merged_with_label: target?.label,
      };
    });
  }

  async toggleMergeTurmas(sourceTurmaId: string, targetTurmaId?: string): Promise<void> {
    // Marca a junção. As turmas continuam separadas no banco; a exibição
    // conjunta pode ser ligada depois sem perder dados.
    await this.client.from('turmas').update({ merged_into: targetTurmaId || null }).eq('id', sourceTurmaId);
  }

  async getAdminMothers(search?: string): Promise<Profile[]> {
    let query = this.client.from('profiles').select('*').order('created_at', { ascending: false });
    if (search) {
      const term = search.replace(/[%,()]/g, '').trim();
      if (term) query = query.or(`nickname.ilike.%${term}%,email.ilike.%${term}%`);
    }
    const { data } = await query;
    return (data as Profile[]) || [];
  }

  async extendMotherAccess(userId: string, newAccessUntil: string): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .update({ access_until: newAccessUntil })
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to extend access');
    return data as Profile;
  }

  async toggleMotherBan(userId: string, ban: boolean): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .update({ banned_community: ban })
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to toggle ban');
    return data as Profile;
  }

  async warnMother(userId: string): Promise<Profile> {
    const { data: current } = await this.client.from('profiles').select('warnings_count').eq('id', userId).single();
    const count = (current?.warnings_count || 0) + 1;
    const { data, error } = await this.client
      .from('profiles')
      .update({ warnings_count: count })
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to warn mother');
    return data as Profile;
  }
}

export function createSupabaseService(url: string, key: string): DataService {
  return new SupabaseService(url, key);
}
