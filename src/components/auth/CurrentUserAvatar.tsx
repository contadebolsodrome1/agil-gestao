import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthContext } from '@/providers/AuthProvider';

interface CurrentUserAvatarProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'h-6 w-6 text-xs',
  md: 'h-8 w-8 text-sm',
  lg: 'h-10 w-10 text-base',
};

export function CurrentUserAvatar({ className, size = 'md' }: CurrentUserAvatarProps) {
  const { user } = useAuthContext();

  const fullName = user?.user_metadata?.full_name || user?.email || '';
  const initials = fullName
    .split(' ')
    .map((n: string) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const avatarUrl = user?.user_metadata?.avatar_url;

  return (
    <Avatar className={`${sizeClasses[size]} ${className || ''}`}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={fullName} />}
      <AvatarFallback className="bg-primary/10 text-primary">
        {initials || '?'}
      </AvatarFallback>
    </Avatar>
  );
}
