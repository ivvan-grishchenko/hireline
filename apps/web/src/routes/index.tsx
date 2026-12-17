import { createFileRoute } from "@tanstack/react-router";

const Home = () => <div>Hello</div>;

export const Route = createFileRoute("/")({ component: Home });
