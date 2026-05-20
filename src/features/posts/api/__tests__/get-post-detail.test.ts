import { getPostDetail } from '../get-post-detail';
import { supabase } from '@/lib/supabase/client';

jest.mock('@/lib/supabase/client');

describe('getPostDetail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch post details successfully', async () => {
    const mockPostData = {
      id: 'post-1',
      title: 'Test Post',
      subtitle: 'Subtitle',
      body: 'Post body content',
      author_name: 'Author Name',
      author_id: 'author-1',
      created_at: new Date().toISOString(),
      image_url: null,
      is_published: true,
      deleted_at: null,
      archived_at: null,
      course_id: null,
      lesson_id: null,
      course_title: null,
      lesson_title: null,
      video_url: null,
      profiles: [{ name: 'Author Name', avatar_url: 'https://example.com/avatar.jpg' }],
      comments: [],
      likesCount: [{ count: 5 }],
    };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockPostData, error: null }),
    });

    const result = await getPostDetail('post-1', 'user-1');

    expect(result.id).toBe('post-1');
    expect(result.title).toBe('Test Post');
    expect(result.author.name).toBe('Author Name');
    expect(result.likesCount).toBe(5);
  });

  it('should throw POST_NOT_FOUND error when post is deleted', async () => {
    const error = { code: 'PGRST116', message: 'No rows returned' };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error }),
    });

    await expect(getPostDetail('post-1', 'user-1')).rejects.toThrow('POST_NOT_FOUND');
  });

  it('should throw error when post is unpublished', async () => {
    const error = { code: 'PGRST116', message: 'No rows returned' };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error }),
    });

    await expect(getPostDetail('post-1', 'user-1')).rejects.toThrow('POST_NOT_FOUND');
  });

  it('should throw error when post is archived', async () => {
    const error = { code: 'PGRST116', message: 'No rows returned' };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error }),
    });

    await expect(getPostDetail('post-1', 'user-1')).rejects.toThrow('POST_NOT_FOUND');
  });

  it('should handle comments correctly', async () => {
    const mockPostData = {
      id: 'post-1',
      title: 'Test Post',
      subtitle: null,
      body: 'Post body',
      author_name: 'Author',
      author_id: 'author-1',
      created_at: new Date().toISOString(),
      image_url: null,
      is_published: true,
      deleted_at: null,
      archived_at: null,
      course_id: null,
      lesson_id: null,
      course_title: null,
      lesson_title: null,
      video_url: null,
      profiles: [{ name: 'Author', avatar_url: null }],
      comments: [
        {
          id: 'comment-1',
          body: 'Great post!',
          author_name: 'Commenter',
          author_id: 'commenter-1',
          created_at: new Date().toISOString(),
          parent_id: null,
          profiles: [{ name: 'Commenter', avatar_url: null }],
        },
        {
          id: 'comment-2',
          body: 'Thanks!',
          author_name: 'Commenter 2',
          author_id: 'commenter-2',
          created_at: new Date().toISOString(),
          parent_id: null,
          profiles: [{ name: 'Commenter 2', avatar_url: null }],
        },
      ],
      likesCount: [{ count: 10 }],
    };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockPostData, error: null }),
    });

    const result = await getPostDetail('post-1', 'user-1');

    expect(result.comments.length).toBe(2);
    expect(result.commentCount).toBe(2);
    expect(result.comments[0].body).toBe('Great post!');
  });

  it('should handle nested comments (replies)', async () => {
    const mockPostData = {
      id: 'post-1',
      title: 'Test Post',
      subtitle: null,
      body: 'Post body',
      author_name: 'Author',
      author_id: 'author-1',
      created_at: new Date().toISOString(),
      image_url: null,
      is_published: true,
      deleted_at: null,
      archived_at: null,
      course_id: null,
      lesson_id: null,
      course_title: null,
      lesson_title: null,
      video_url: null,
      profiles: [{ name: 'Author', avatar_url: null }],
      comments: [
        {
          id: 'comment-1',
          body: 'Great post!',
          author_name: 'Commenter',
          author_id: 'commenter-1',
          created_at: new Date().toISOString(),
          parent_id: null,
          profiles: [{ name: 'Commenter', avatar_url: null }],
        },
        {
          id: 'reply-1',
          body: 'Thanks for the feedback!',
          author_name: 'Author',
          author_id: 'author-1',
          created_at: new Date().toISOString(),
          parent_id: 'comment-1',
          profiles: [{ name: 'Author', avatar_url: null }],
        },
      ],
      likesCount: [{ count: 10 }],
    };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockPostData, error: null }),
    });

    const result = await getPostDetail('post-1', 'user-1');

    expect(result.comments.length).toBe(1);
    expect(result.comments[0].replies.length).toBe(1);
    expect(result.comments[0].replies[0].body).toBe('Thanks for the feedback!');
  });

  it('should return 0 likes when likesCount is empty', async () => {
    const mockPostData = {
      id: 'post-1',
      title: 'Test Post',
      subtitle: null,
      body: 'Post body',
      author_name: 'Author',
      author_id: 'author-1',
      created_at: new Date().toISOString(),
      image_url: null,
      is_published: true,
      deleted_at: null,
      archived_at: null,
      course_id: null,
      lesson_id: null,
      course_title: null,
      lesson_title: null,
      video_url: null,
      profiles: [{ name: 'Author', avatar_url: null }],
      comments: [],
      likesCount: [],
    };

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      is: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: mockPostData, error: null }),
    });

    const result = await getPostDetail('post-1', 'user-1');

    expect(result.likesCount).toBe(0);
  });

  it('should validate is_published filter is applied', async () => {
    const error = { code: 'PGRST116', message: 'No rows returned' };

    const eqMock = jest.fn().mockReturnThis();
    const isMock = jest.fn().mockReturnThis();

    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: eqMock,
      is: isMock,
      single: jest.fn().mockResolvedValue({ data: null, error }),
    });

    await expect(getPostDetail('post-1', 'user-1')).rejects.toThrow('POST_NOT_FOUND');

    expect(eqMock).toHaveBeenCalledWith('is_published', true);
    expect(isMock).toHaveBeenCalledWith('deleted_at', null);
    expect(isMock).toHaveBeenCalledWith('archived_at', null);
  });
});
