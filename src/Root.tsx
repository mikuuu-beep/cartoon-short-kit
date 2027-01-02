import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { Petrov, PETROV_FRAMES } from "./videos/petrov/Petrov";
import { OurangMedan, OURANG_FRAMES } from "./videos/ourangmedan/OurangMedan";
import { FlannanTest, FLANNAN_TEST_FRAMES } from "./videos/flannan/FlannanTest";
import { FlannanBlock1, FLANNAN_BLOCK1_FRAMES } from "./videos/flannan/FlannanBlock1";
import { FlannanBlock2, FLANNAN_BLOCK2_FRAMES } from "./videos/flannan/FlannanBlock2";
import { FlannanBlock3, FLANNAN_BLOCK3_FRAMES } from "./videos/flannan/FlannanBlock3";
import { ArchDamBlock1, ARCHDAM_FRAMES } from "./videos/archdam/ArchDamBlock1";
import { ArchDamBlock2, ARCHDAM_BLOCK2_FRAMES } from "./videos/archdam/ArchDamBlock2";
import { ArchDamBlock3, ARCHDAM_BLOCK3_FRAMES } from "./videos/archdam/ArchDamBlock3";
import { BulbBowBlock1, BULBBOW_BLOCK1_FRAMES } from "./videos/bulbbow/BulbBowBlock1";
import { BulbBowBlock2, BULBBOW_BLOCK2_FRAMES } from "./videos/bulbbow/BulbBowBlock2";
import { BulbBowBlock3, BULBBOW_BLOCK3_FRAMES } from "./videos/bulbbow/BulbBowBlock3";
import { PlanetX2Block1, PLANETX2_BLOCK1_FRAMES } from "./videos/planetx2/PlanetX2Block1";
import { PlanetX2Block2, PLANETX2_BLOCK2_FRAMES } from "./videos/planetx2/PlanetX2Block2";
import { PlanetX2Block3, PLANETX2_BLOCK3_FRAMES } from "./videos/planetx2/PlanetX2Block3";
import { HawkingBlock1, HAWKING_BLOCK1_FRAMES } from "./videos/hawking/HawkingBlock1";
import { HawkingBlock2, HAWKING_BLOCK2_FRAMES } from "./videos/hawking/HawkingBlock2";
import { HawkingBlock3, HAWKING_BLOCK3_FRAMES } from "./videos/hawking/HawkingBlock3";
import { Ch1Hook } from "./somerton/Ch1Hook";
import { Ch2NoLabels } from "./somerton/Ch2NoLabels";
import { Ch3BookCode } from "./somerton/Ch3BookCode";
import { Ch4NurseSpy } from "./somerton/Ch4NurseSpy";
import { Ch5DnaTwist } from "./somerton/Ch5DnaTwist";
import { Ch6OpenQuestions } from "./somerton/Ch6OpenQuestions";
import { CHAPTER_BY_ID } from "./somerton/story";
import {
  MostWanted30Days,
  MOST_WANTED_FPS,
  MOST_WANTED_FRAMES,
  MOST_WANTED_HEIGHT,
  MOST_WANTED_WIDTH,
} from "./videos/mostwanted30days/MostWanted30Days";

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

export const Root: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="Petrov"
      component={Petrov}
      durationInFrames={PETROV_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="OurangMedan"
      component={OurangMedan}
      durationInFrames={OURANG_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="FlannanTest"
      component={FlannanTest}
      durationInFrames={FLANNAN_TEST_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="FlannanBlock1"
      component={FlannanBlock1}
      durationInFrames={FLANNAN_BLOCK1_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="FlannanBlock2"
      component={FlannanBlock2}
      durationInFrames={FLANNAN_BLOCK2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="FlannanBlock3"
      component={FlannanBlock3}
      durationInFrames={FLANNAN_BLOCK3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ArchDamBlock1"
      component={ArchDamBlock1}
      durationInFrames={ARCHDAM_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ArchDamBlock2"
      component={ArchDamBlock2}
      durationInFrames={ARCHDAM_BLOCK2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="ArchDamBlock3"
      component={ArchDamBlock3}
      durationInFrames={ARCHDAM_BLOCK3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="BulbBowBlock1"
      component={BulbBowBlock1}
      durationInFrames={BULBBOW_BLOCK1_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="BulbBowBlock2"
      component={BulbBowBlock2}
      durationInFrames={BULBBOW_BLOCK2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="BulbBowBlock3"
      component={BulbBowBlock3}
      durationInFrames={BULBBOW_BLOCK3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="PlanetX2Block1"
      component={PlanetX2Block1}
      durationInFrames={PLANETX2_BLOCK1_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="PlanetX2Block2"
      component={PlanetX2Block2}
      durationInFrames={PLANETX2_BLOCK2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="PlanetX2Block3"
      component={PlanetX2Block3}
      durationInFrames={PLANETX2_BLOCK3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="HawkingBlock1"
      component={HawkingBlock1}
      durationInFrames={HAWKING_BLOCK1_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="HawkingBlock2"
      component={HawkingBlock2}
      durationInFrames={HAWKING_BLOCK2_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="HawkingBlock3"
      component={HawkingBlock3}
      durationInFrames={HAWKING_BLOCK3_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="Somerton-Ch1"
      component={Ch1Hook}
      durationInFrames={CHAPTER_BY_ID.ch1.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Somerton-Ch2"
      component={Ch2NoLabels}
      durationInFrames={CHAPTER_BY_ID.ch2.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Somerton-Ch3"
      component={Ch3BookCode}
      durationInFrames={CHAPTER_BY_ID.ch3.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Somerton-Ch4"
      component={Ch4NurseSpy}
      durationInFrames={CHAPTER_BY_ID.ch4.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Somerton-Ch5"
      component={Ch5DnaTwist}
      durationInFrames={CHAPTER_BY_ID.ch5.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="Somerton-Ch6"
      component={Ch6OpenQuestions}
      durationInFrames={CHAPTER_BY_ID.ch6.durationInFrames}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="MostWanted30Days"
      component={MostWanted30Days}
      durationInFrames={MOST_WANTED_FRAMES}
      fps={MOST_WANTED_FPS}
      width={MOST_WANTED_WIDTH}
      height={MOST_WANTED_HEIGHT}
    />
  </>
);
