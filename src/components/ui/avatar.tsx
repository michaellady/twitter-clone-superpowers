type AvatarProps = {
  username: string;
  size?: "sm" | "md" | "lg";
};

const gradients = [
  "from-[#667eea] to-[#764ba2]",
  "from-[#f59e0b] to-[#ef4444]",
  "from-[#10b981] to-[#059669]",
  "from-[#8b5cf6] to-[#6366f1]",
  "from-[#ec4899] to-[#f43f5e]",
  "from-[#06b6d4] to-[#0284c7]",
  "from-[#f97316] to-[#ea580c]",
  "from-[#14b8a6] to-[#0d9488]",
];

function hashUsername(username: string): number {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash << 5) - hash + username.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

const sizes = {
  sm: "w-9 h-9 text-sm",
  md: "w-11 h-11 text-base",
  lg: "w-16 h-16 text-xl",
};

export function Avatar({ username, size = "md" }: AvatarProps) {
  const gradient = gradients[hashUsername(username) % gradients.length];
  const initial = username.charAt(0).toUpperCase();

  return (
    <div
      className={`${sizes[size]} bg-gradient-to-br ${gradient} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}
    >
      {initial}
    </div>
  );
}
