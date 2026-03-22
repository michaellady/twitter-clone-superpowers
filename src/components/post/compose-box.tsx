"use client";

import { useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { createPost } from "@/actions/posts";

type ComposeBoxProps = {
  username: string;
  parentId?: string;
  placeholder?: string;
};

export function ComposeBox({
  username,
  parentId,
  placeholder = "What's happening?",
}: ComposeBoxProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const remaining = 280 - content.length;
  const isOverLimit = remaining < 0;
  const isEmpty = content.trim().length === 0;

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createPost(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        setContent("");
        setError("");
      }
    });
  }

  return (
    <div className="px-5 py-4 border-b border-gray-100">
      <form ref={formRef} action={handleSubmit} className="flex gap-3">
        <Avatar username={username} />
        <div className="flex-1">
          <textarea
            name="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            rows={2}
            className="w-full resize-none text-lg placeholder-gray-400 focus:outline-none bg-transparent"
          />
          {parentId && <input type="hidden" name="parentId" value={parentId} />}
          {error && <p className="text-sm text-red-500 mb-2">{error}</p>}
          <div className="flex items-center justify-end gap-3">
            <span
              className={`text-sm ${
                isOverLimit
                  ? "text-red-500"
                  : remaining <= 20
                  ? "text-yellow-500"
                  : "text-gray-400"
              }`}
            >
              {remaining}
            </span>
            <Button
              type="submit"
              disabled={isPending || isEmpty || isOverLimit}
              size="sm"
            >
              {isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
