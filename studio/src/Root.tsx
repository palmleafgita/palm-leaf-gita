import React from "react";
import { Composition } from "remotion";
import { GitaProps } from "./Gita";
import { GitaLeaf } from "./GitaLeaf";

const blank = { slug: "", lang: "en", ref: "1.1", duration: 10, scenes: [], words: [], shlok: [] } as unknown as GitaProps;
export const Root: React.FC = () => (
  <Composition id="GitaLeaf" component={GitaLeaf} defaultProps={blank} calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(props.duration * 30) })} durationInFrames={300} fps={30} width={1080} height={1920} />
);
