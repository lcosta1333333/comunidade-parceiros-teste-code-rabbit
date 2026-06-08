export const followUser = async (followingId: string): Promise<void> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "followUser",
      args: [followingId],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }
};
