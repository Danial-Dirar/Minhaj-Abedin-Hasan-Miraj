import { Contact, Experience, Hero, Statement, Strip, Trust } from "@/components/home";
import { Wall, WorkIndex } from "@/components/work";

export default function Home() {
  return (
    <>
      <Hero />
      <Strip />
      <Statement />
      <Wall />
      <WorkIndex />
      <Trust />
      <Experience />
      <Contact />
    </>
  );
}
