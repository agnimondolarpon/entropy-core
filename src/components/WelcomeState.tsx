import { SparkIcon } from './icons';

export function WelcomeState() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <SparkIcon className="h-8 w-8 text-accent" />
      <h1 className="font-serif text-[26px] font-medium leading-snug text-text-primary">
        What can we tackle together?
      </h1>
    </div>
  );
}

export default WelcomeState;
