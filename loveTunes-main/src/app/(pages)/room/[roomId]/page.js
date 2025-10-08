'use client';
import dynamic from 'next/dynamic';
import React from 'react';

const ChatRoom = dynamic(() => import('@/app/_components/chat/page'), {
  ssr: false,
});

const Page = ({ params }) => {
  const { roomId } = React.use(params);
  return <ChatRoom roomId={roomId} />;
};

export default Page;