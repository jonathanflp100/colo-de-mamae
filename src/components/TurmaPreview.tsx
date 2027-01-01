import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, ArrowRight, PenLine } from 'lucide-react';
import { dataService } from '../data/dataService';
import { Post } from '../data/types';

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'agora';
  if (mins < 60) return `há ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  const d = Math.round(h / 24);
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`;
}

/** Duas conversas mais recentes da turma de verdade (sem conteúdo inventado). */
export const TurmaPreview: React.FC<{ turmaId?: string | null; userId?: string | null }> = ({ turmaId, userId }) => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    let alive = true;
    if (!turmaId) {
      setPosts([]);
      return;
    }
    dataService
      .getPosts(turmaId, userId || undefined, undefined, 1, 2)
      .then((r) => alive && setPosts(r.posts.slice(0, 2)))
      .catch(() => alive && setPosts([]));
    return () => {
      alive = false;
    };
  }, [turmaId, userId]);

  return (
    <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-[#C93468] dark:text-[#FAD3E1]" />
          <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">Agora na sua turma</h4>
        </div>
        <button
          type="button"
          onClick={() => navigate('/turma')}
          className="text-xs font-semibold text-[#C93468] dark:text-[#FAD3E1] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Ver feed</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {posts === null ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <button
          type="button"
          onClick={() => navigate('/turma')}
          className="w-full p-4 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-dashed border-[#FAD3E1] dark:border-[#3B2A3F] text-left flex items-center gap-3 cursor-pointer"
        >
          <PenLine className="w-5 h-5 text-[#C93468] shrink-0" />
          <span className="text-xs text-[#3A2440] dark:text-[#EBD8E6]">
            Sua turma está começando. <strong>Seja a primeira a fazer uma pergunta</strong>: as outras mães vão adorar.
          </span>
        </button>
      ) : (
        <div className="space-y-2 text-xs">
          {posts.map((p) => (
            <div
              key={p.id}
              onClick={() => navigate('/turma')}
              className="p-3 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-[#FAD3E1]/50 dark:border-[#3B2A3F] hover:border-[#C93468]/40 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-[11px] text-[#3A2440]/60 dark:text-[#8E7A93] mb-1">
                <span className="font-semibold text-[#C93468] dark:text-[#FAD3E1]">{p.author_nickname}</span>
                <span>{timeAgo(p.created_at)}</span>
              </div>
              <p className="font-medium text-[#3A2440] dark:text-[#FCEFF5] line-clamp-2">{p.body}</p>
              <span className="text-[10px] text-[#13806E] dark:text-[#7FD6C2] mt-1 inline-block font-semibold">
                💬 {p.comment_count > 0 ? `${p.comment_count} ${p.comment_count === 1 ? 'resposta' : 'respostas'}` : 'Seja a primeira a responder'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
