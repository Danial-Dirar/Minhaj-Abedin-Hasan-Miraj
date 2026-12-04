import { Contact, Experience, FloatingNav, Hero, Statement, Strip, Trust } from "@/components/home";
import { Wall, WorkIndex } from "@/components/work";

export default function Home() {
  return (
    <>
      <FloatingNav />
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
