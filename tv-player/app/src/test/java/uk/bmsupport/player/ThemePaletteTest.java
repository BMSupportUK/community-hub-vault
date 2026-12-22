package uk.bmsupport.player;
import org.junit.Test;
import static org.junit.Assert.*;
public class ThemePaletteTest {
 @Test public void invalidColourRestoresStandard(){
  for(String colour:new String[]{null,"","red;}"}){ThemePalette.Palette p=ThemePalette.from(colour);assertEquals(ThemePalette.BACKGROUND,p.background);assertEquals(ThemePalette.SURFACE,p.surface);assertEquals(ThemePalette.ACCENT,p.accent);}
 }
 @Test public void allThemesKeepReadableTextAndFocus(){
  for(String colour:new String[]{"#D488A8","#668EB4","#A66560","#B8963F","#111111","#FFFFFF","#000000"}){
   ThemePalette.Palette p=ThemePalette.from(colour);
   assertNotEquals(ThemePalette.BACKGROUND,p.background);
   assertTrue(ThemePalette.contrast(0xFFF1F5F9,p.background)>=4.5);
   assertTrue(ThemePalette.contrast(p.accent,p.surface)>=3);
   assertTrue(ThemePalette.contrast(p.accent,p.raised)>=3);
   assertTrue(ThemePalette.contrast(p.accent,p.accentForeground)>=4.5);
   assertTrue(ThemePalette.contrast(0xFFF1F5F9,p.surface)>=4.5);
   assertTrue(ThemePalette.contrast(p.muted,p.raised)>=4.5);
  }
 }
 @Test public void statusColoursAndAlphaArePreserved(){
  ThemePalette.Palette previous=ThemePalette.current;
  try{ThemePalette.current=ThemePalette.from("#D488A8");assertEquals(0xFFF9C55B,ThemePalette.colour(0xFFF9C55B));assertEquals(0xFF53D4A3,ThemePalette.colour(0xFF53D4A3));assertEquals(0xB3000000,ThemePalette.colour(0xB316213A)&0xFF000000);assertEquals(0xFF3B2C38,ThemePalette.background());assertEquals(0xB33B2C38,ThemePalette.colour(0xB30B1220));}
  finally{ThemePalette.current=previous;}
 }
 @Test public void switchingAndResetDoNotRetainTint(){assertNotEquals(ThemePalette.from("#D488A8").surface,ThemePalette.from("#668EB4").surface);assertEquals(ThemePalette.SURFACE,ThemePalette.from(null).surface);}
 @Test public void backgroundsFollowThemeRatherThanNavy(){assertEquals(0xFF3B2C38,ThemePalette.from("#D488A8").background);assertEquals(0xFF232D3B,ThemePalette.from("#668EB4").background);assertEquals(0xFF352F21,ThemePalette.from("#B8963F").background);assertEquals(ThemePalette.BACKGROUND,ThemePalette.from(null).background);}
}
