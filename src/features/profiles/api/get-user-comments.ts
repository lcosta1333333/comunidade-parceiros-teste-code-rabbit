export interface UserComment {
  id: string;
  body: string;
  createdAt: string;
  postId: string;
  postTitle: string;
}

export const getUserComments = async (userId: string): Promise<UserComment[]> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getUserComments",
      args: [userId],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
};
