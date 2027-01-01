import React from 'react';
import { Bell, X, Check, MessageCircle, Heart, Sparkles, MessageSquare } from 'lucide-react';
import { AppNotification } from '../data/types';
import { formatFriendlyDate } from '../lib/dateUtils';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllAsRead: () => void;
  onSelectNotification?: (notif: AppNotification) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
  onSelectNotification,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-sm max-h-[85vh] rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-5 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[#C93468] dark:text-[#FAD3E1]">
                Notificações
              </h3>
              {unreadCount > 0 && (
                <span className="text-[10px] text-[#13806E] dark:text-[#7FD6C2] font-semibold">
                  {unreadCount} nova{unreadCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-[11px] text-[#C93468] dark:text-[#FAD3E1] font-semibold hover:underline cursor-pointer"
              >
                Marcar lidas
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#3A2440]/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="overflow-y-auto space-y-2 py-3 flex-1 text-xs">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-[#3A2440]/60 dark:text-[#8E7A93]">
              <Sparkles className="w-8 h-8 mx-auto text-[#FAD3E1] mb-2" />
              <p>Nenhuma notificação recente.</p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isHelpful = notif.title.includes('ajudou');
              const isAnswer = notif.title.includes('respondeu');
              const isMessage = notif.title.includes('mensagem');

              return (
                <div
                  key={notif.id}
                  onClick={() => onSelectNotification?.(notif)}
                  className={`p-3 rounded-2xl border transition cursor-pointer flex items-start gap-3 ${
                    notif.read
                      ? 'bg-white/70 dark:bg-[#1D1521]/70 border-[#FAD3E1]/40 dark:border-[#3B2A3F] opacity-80'
                      : 'bg-white dark:bg-[#1D1521] border-[#C93468]/40 dark:border-[#FAD3E1]/40 shadow-xs ring-1 ring-[#C93468]/10'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] flex items-center justify-center shrink-0 mt-0.5">
                    {isHelpful ? (
                      <Heart className="w-4 h-4 text-[#C93468] fill-[#FAD3E1]" />
                    ) : isAnswer ? (
                      <MessageCircle className="w-4 h-4 text-[#13806E]" />
                    ) : isMessage ? (
                      <MessageSquare className="w-4 h-4 text-[#C93468]" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#C93468]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <h4 className="font-bold text-xs text-[#3A2440] dark:text-[#FCEFF5] truncate">
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-[#C93468] shrink-0 ml-2" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#3A2440]/75 dark:text-[#DCC9DD] leading-relaxed">
                      {notif.body}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
