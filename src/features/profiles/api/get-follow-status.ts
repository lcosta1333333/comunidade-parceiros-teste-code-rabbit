export const getFollowStatus = async (
  currentUserId: string,
  targetUserId: string
): Promise<boolean> => {
  const res = await fetch("/api/db-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      queryName: "getFollowStatus",
      args: [currentUserId, targetUserId],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
};
